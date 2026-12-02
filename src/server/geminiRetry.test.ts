import test from 'node:test';
import assert from 'node:assert/strict';
import {
  callWithRetryAndFallback,
  FALLBACK_GEMINI_FLASH_MODEL,
  is503Error,
  isModelUnavailableError,
  PRIMARY_GEMINI_FLASH_MODEL,
} from './geminiRetry.ts';

test('is503Error and isModelUnavailableError detect 503, 429 quota, 404, and timeouts', () => {
  assert.equal(is503Error({ status: 503 }), true);
  assert.equal(is503Error({ code: 503 }), true);
  assert.equal(is503Error(new Error('503 Service Unavailable')), true);
  assert.equal(is503Error({ error: { status: 'UNAVAILABLE' } }), true);
  assert.equal(is503Error({ status: 400, message: 'Bad request' }), false);

  assert.equal(isModelUnavailableError({ status: 429, message: 'RESOURCE_EXHAUSTED' }), true);
  assert.equal(isModelUnavailableError({ status: 404, message: 'NOT_FOUND' }), true);
  assert.equal(isModelUnavailableError({ status: 504, message: 'DEADLINE_EXCEEDED' }), true);
  assert.equal(isModelUnavailableError({ status: 403, message: 'PERMISSION_DENIED' }), false);
});

test('callWithRetryAndFallback retries after 2s, 4s, 8s on 503 then falls back to another Flash model', async () => {
  const recordedDelays: number[] = [];
  const calledModels: string[] = [];

  const result = await callWithRetryAndFallback({
    fallbackModels: [FALLBACK_GEMINI_FLASH_MODEL],
    sleep: async (ms) => {
      recordedDelays.push(ms);
    },
    execute: async (model) => {
      calledModels.push(model);
      if (model === PRIMARY_GEMINI_FLASH_MODEL) {
        const err = new Error('503 Service Unavailable') as Error & { status: number };
        err.status = 503;
        throw err;
      }
      return { ok: true, model };
    },
  });

  assert.deepEqual(recordedDelays, [2000, 4000, 8000]);
  assert.deepEqual(calledModels, [
    PRIMARY_GEMINI_FLASH_MODEL,
    PRIMARY_GEMINI_FLASH_MODEL,
    PRIMARY_GEMINI_FLASH_MODEL,
    PRIMARY_GEMINI_FLASH_MODEL,
    FALLBACK_GEMINI_FLASH_MODEL,
  ]);
  assert.equal(result.modelUsed, FALLBACK_GEMINI_FLASH_MODEL);
  assert.equal(result.usedFallbackModel, true);
  assert.equal(result.retriedCount, 3);
  assert.deepEqual(result.data, { ok: true, model: FALLBACK_GEMINI_FLASH_MODEL });
});

test('callWithRetryAndFallback immediately fails over on 429 quota or 404 and cascades through fallback Flash models', async () => {
  const recordedDelays: number[] = [];
  const calledModels: string[] = [];

  const result = await callWithRetryAndFallback({
    fallbackModels: ['gemini-3.1-flash-lite', 'gemini-3.5-flash-lite'],
    sleep: async (ms) => {
      recordedDelays.push(ms);
    },
    execute: async (model) => {
      calledModels.push(model);
      if (model === PRIMARY_GEMINI_FLASH_MODEL) {
        const err = new Error('Quota exceeded RESOURCE_EXHAUSTED') as Error & { status: number };
        err.status = 429;
        throw err;
      }
      if (model === 'gemini-3.1-flash-lite') {
        const err = new Error('503 UNAVAILABLE') as Error & { status: number };
        err.status = 503;
        throw err;
      }
      return { ok: true, model };
    },
  });

  assert.deepEqual(recordedDelays, []);
  assert.deepEqual(calledModels, [
    PRIMARY_GEMINI_FLASH_MODEL,
    'gemini-3.1-flash-lite',
    'gemini-3.5-flash-lite',
  ]);
  assert.equal(result.modelUsed, 'gemini-3.5-flash-lite');
  assert.equal(result.usedFallbackModel, true);
});

test('callWithRetryAndFallback does not retry or fall back on invalid-request / permission errors', async () => {
  const recordedDelays: number[] = [];
  let calls = 0;

  await assert.rejects(
    callWithRetryAndFallback({
      sleep: async (ms) => {
        recordedDelays.push(ms);
      },
      execute: async () => {
        calls += 1;
        const err = new Error('PERMISSION_DENIED') as Error & { status: number };
        err.status = 403;
        throw err;
      },
    }),
    /PERMISSION_DENIED/
  );

  assert.equal(calls, 1);
  assert.deepEqual(recordedDelays, []);
});

test('callWithRetryAndFallback aborts hung attempt after attemptTimeoutMs and fails over cleanly', async () => {
  const calledModels: string[] = [];

  const result = await callWithRetryAndFallback({
    fallbackModels: ['gemini-3.5-flash-lite'],
    attemptTimeoutMs: 40,
    totalTimeoutMs: 500,
    execute: async (model, _idx, signal) => {
      calledModels.push(model);
      if (model === PRIMARY_GEMINI_FLASH_MODEL) {
        await new Promise((resolve) => setTimeout(resolve, 200));
        if (signal?.aborted) throw new Error('Aborted');
      }
      return { ok: true, model };
    },
  });

  assert.deepEqual(calledModels, [PRIMARY_GEMINI_FLASH_MODEL, 'gemini-3.5-flash-lite']);
  assert.equal(result.modelUsed, 'gemini-3.5-flash-lite');
});

test('callWithRetryAndFallback throws friendly 504 error when totalTimeoutMs budget is exhausted', async () => {
  await assert.rejects(
    callWithRetryAndFallback({
      fallbackModels: ['gemini-3.5-flash-lite'],
      attemptTimeoutMs: 40,
      totalTimeoutMs: 60,
      execute: async () => {
        await new Promise((resolve) => setTimeout(resolve, 200));
        return { ok: true };
      },
    }),
    /longer than 60 seconds/
  );
});

