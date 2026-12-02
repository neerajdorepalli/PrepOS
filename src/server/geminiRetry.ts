export const PRIMARY_GEMINI_FLASH_MODEL = 'gemini-4-hydrogen';
export const FALLBACK_GEMINI_FLASH_MODEL = 'gemini-3.5-flash-lite';
export const FALLBACK_GEMINI_FLASH_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-flash-lite-latest',
  'gemini-3.1-flash-lite',
];
export const DEFAULT_503_RETRY_DELAYS_MS = [2000, 4000, 8000];
export const DEFAULT_ATTEMPT_TIMEOUT_MS = 25000;
export const DEFAULT_TOTAL_TIMEOUT_MS = 55000;

function extractErrorParts(error: unknown): { numericCodes: number[]; text: string; name: string } {
  if (!error || typeof error !== 'object') {
    return {
      numericCodes: [],
      text: typeof error === 'string' ? error : '',
      name: '',
    };
  }

  const errObj = error as {
    name?: unknown;
    status?: unknown;
    statusCode?: unknown;
    code?: unknown;
    message?: unknown;
    error?: { code?: unknown; status?: unknown; message?: unknown };
  };

  const numericCodes = [errObj.status, errObj.statusCode, errObj.code, errObj.error?.code]
    .map((val) =>
      typeof val === 'number' ? val : typeof val === 'string' && /^\d+$/.test(val) ? Number(val) : NaN
    )
    .filter((n) => !Number.isNaN(n));

  const text = [
    errObj.status,
    errObj.code,
    errObj.message,
    errObj.error?.status,
    errObj.error?.message,
  ]
    .filter((v): v is string => typeof v === 'string')
    .join(' ');

  return {
    numericCodes,
    text,
    name: typeof errObj.name === 'string' ? errObj.name : '',
  };
}

export function is503Error(error: unknown): boolean {
  const { numericCodes, text } = extractErrorParts(error);
  if (numericCodes.includes(503)) {
    return true;
  }
  return /\b503\b|service unavailable|UNAVAILABLE|model is overloaded/i.test(text);
}

export function isTimeoutError(error: unknown): boolean {
  const { numericCodes, text, name } = extractErrorParts(error);
  if (numericCodes.includes(504) || numericCodes.includes(408)) {
    return true;
  }
  if (name === 'AbortError' || name === 'TimeoutError') {
    return true;
  }
  return /DEADLINE_EXCEEDED|ETIMEDOUT|timed out|timeout|aborted/i.test(text);
}

/**
 * Returns true when a model failed due to unavailability, quota exhaustion,
 * deprecation/not-found, overload, or transient gateway/timeout errors so we
 * can automatically fail over to an available Flash model.
 */
export function isModelUnavailableError(error: unknown): boolean {
  if (is503Error(error) || isTimeoutError(error)) {
    return true;
  }

  const { numericCodes, text } = extractErrorParts(error);

  if (numericCodes.some((c) => [404, 429, 500, 502, 503, 504].includes(c))) {
    return true;
  }

  // Never mask explicit auth / bad-key / invalid-argument errors as model unavailability
  if (/API_KEY_INVALID|PERMISSION_DENIED|invalid api key/i.test(text)) {
    return false;
  }

  return /RESOURCE_EXHAUSTED|quota exceeded|rate limit|NOT_FOUND|no longer available|DEADLINE_EXCEEDED|INTERNAL|ECONNRESET|ETIMEDOUT|fetch failed|high demand/i.test(
    text
  );
}

function createTotalTimeoutError(): Error & { status: number; isTotalTimeout: boolean } {
  const err = new Error(
    'Our AI placement advisor took longer than 60 seconds. Your profile and progress are safe — please click Retry to try again.'
  ) as Error & { status: number; isTotalTimeout: boolean };
  err.status = 504;
  err.isTotalTimeout = true;
  return err;
}

export interface RetryFallbackOptions<T> {
  primaryModel?: string;
  fallbackModel?: string;
  fallbackModels?: string[];
  retryDelaysMs?: number[];
  attemptTimeoutMs?: number;
  totalTimeoutMs?: number;
  now?: () => number;
  sleep?: (ms: number) => Promise<void>;
  execute: (model: string, attemptIndex: number, signal?: AbortSignal) => Promise<T>;
  onRetryLog?: (info: { model: string; delayMs: number; attempt: number }) => void;
}

export interface RetryFallbackResult<T> {
  data: T;
  modelUsed: string;
  retriedCount: number;
  usedFallbackModel: boolean;
}

const defaultSleep = (ms: number) =>
  new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });

async function runAttemptWithTimeout<T>(
  execute: (signal: AbortSignal) => Promise<T>,
  timeoutMs: number
): Promise<T> {
  if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) {
    throw createTotalTimeoutError();
  }

  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;

  try {
    return await Promise.race([
      execute(controller.signal),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          controller.abort();
          const err = new Error(`Model request timed out after ${Math.round(timeoutMs / 1000)}s`) as Error & {
            status?: number;
          };
          err.status = 504;
          err.name = 'TimeoutError';
          reject(err);
        }, timeoutMs);
      }),
    ]);
  } finally {
    if (timer !== undefined) {
      clearTimeout(timer);
    }
  }
}

/**
 * Calls Gemini with the required 503 retry schedule (2s, 4s, 8s) on the primary
 * Gemini Flash model, then switches to available fallback Gemini Flash models
 * on 503 or any model-unavailable error (429 quota, 404 not found, 504 timeout, etc.),
 * bounded by a strict total timeout (default 55s so server + client stay within 60s).
 */
export async function callWithRetryAndFallback<T>(
  options: RetryFallbackOptions<T>
): Promise<RetryFallbackResult<T>> {
  const primaryModel = options.primaryModel ?? PRIMARY_GEMINI_FLASH_MODEL;
  const fallbackList =
    options.fallbackModels ??
    (options.fallbackModel ? [options.fallbackModel] : FALLBACK_GEMINI_FLASH_MODELS);
  const retryDelaysMs = options.retryDelaysMs ?? DEFAULT_503_RETRY_DELAYS_MS;
  const attemptTimeoutMs = options.attemptTimeoutMs ?? DEFAULT_ATTEMPT_TIMEOUT_MS;
  const totalTimeoutMs = options.totalTimeoutMs ?? DEFAULT_TOTAL_TIMEOUT_MS;
  const now = options.now ?? Date.now;
  const sleep = options.sleep ?? defaultSleep;

  const deadline = now() + totalTimeoutMs;
  const minBudgetMs = Math.min(500, Math.floor(totalTimeoutMs * 0.1));
  let retriedCount = 0;
  let totalAttempts = 0;
  let lastError: unknown;

  const remainingMs = () => deadline - now();

  // Attempt 0 + retries after 2s, 4s, 8s (only on 503) on primary model
  for (let attempt = 0; attempt <= retryDelaysMs.length; attempt++) {
    const budget = remainingMs();
    if (budget <= minBudgetMs) {
      throw createTotalTimeoutError();
    }

    try {
      const data = await runAttemptWithTimeout(
        (signal) => options.execute(primaryModel, totalAttempts++, signal),
        Math.min(attemptTimeoutMs, budget)
      );
      return {
        data,
        modelUsed: primaryModel,
        retriedCount,
        usedFallbackModel: false,
      };
    } catch (err) {
      lastError = err;

      if (remainingMs() <= minBudgetMs) {
        throw createTotalTimeoutError();
      }

      if (is503Error(err)) {
        if (attempt < retryDelaysMs.length) {
          const delayMs = retryDelaysMs[attempt];
          // Do not burn the remaining total budget sleeping if not enough time remains for another attempt
          if (remainingMs() <= delayMs + 2500) {
            break;
          }
          retriedCount += 1;
          options.onRetryLog?.({
            model: primaryModel,
            delayMs,
            attempt: attempt + 1,
          });
          await sleep(delayMs);
          continue;
        }
        // Exhausted 503 retries -> fall through to fallback models
        break;
      }

      if (isModelUnavailableError(err)) {
        // Non-503 model unavailability (429 quota, 404, 504 timeout, etc.) -> fail over immediately
        break;
      }

      throw err;
    }
  }

  for (const fallbackModel of fallbackList) {
    if (!fallbackModel || fallbackModel === primaryModel) continue;

    const budget = remainingMs();
    if (budget <= minBudgetMs) {
      throw createTotalTimeoutError();
    }

    try {
      const data = await runAttemptWithTimeout(
        (signal) => options.execute(fallbackModel, totalAttempts++, signal),
        Math.min(attemptTimeoutMs, budget)
      );
      return {
        data,
        modelUsed: fallbackModel,
        retriedCount,
        usedFallbackModel: true,
      };
    } catch (err) {
      lastError = err;
      if (remainingMs() <= minBudgetMs) {
        throw createTotalTimeoutError();
      }
      if (!isModelUnavailableError(err)) {
        throw err;
      }
    }
  }

  throw lastError;
}
