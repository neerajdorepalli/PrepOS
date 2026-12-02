import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { DailyTask, StudentProfile, WeekPlan } from './src/types/prepos.ts';
import { extractFriendlyErrorMessage, validateStudentProfile } from './src/utils/planLogic.ts';
import { generateFullCareerPlan, generateWeeklyReplan } from './src/server/geminiService.ts';
import { is503Error, isTimeoutError } from './src/server/geminiRetry.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DIAG_LOG = '/tmp/prepos-diag.log';

function logServerEvent(label: string, detail: unknown) {
  const line = `[${new Date().toISOString()}] ${label}: ${
    typeof detail === 'string' ? detail : JSON.stringify(detail)
  }\n`;
  console.error(line.trim());
  try {
    fs.appendFileSync(DIAG_LOG, line);
  } catch {
    // ignore log write errors
  }
}

const app = express();
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.post('/api/prepos/generate', async (req, res) => {
  try {
    const body = req.body as { profile?: StudentProfile } | undefined;
    const profile = body?.profile;

    if (!profile || typeof profile !== 'object') {
      res.status(400).json({ error: 'Please complete your student profile before generating a plan.' });
      return;
    }

    const validation = validateStudentProfile(profile);
    if (!validation.valid) {
      const firstError = Object.values(validation.errors)[0] ?? 'Please check your profile inputs.';
      res.status(400).json({ error: firstError, fieldErrors: validation.errors });
      return;
    }

    const plan = await generateFullCareerPlan(profile);
    logServerEvent('GENERATE_OK', { modelUsed: plan.modelUsed });
    res.json(plan);
  } catch (err) {
    const e = err as { status?: unknown; code?: unknown; message?: string };
    logServerEvent('GENERATE_ERROR', { status: e?.status, code: e?.code, message: e?.message });
    const status = is503Error(err) ? 503 : isTimeoutError(err) ? 504 : 500;
    const friendlyMessage = extractFriendlyErrorMessage(err);
    res.status(status).json({ error: friendlyMessage });
  }
});

app.post('/api/prepos/checkin', async (req, res) => {
  try {
    const body = req.body as
      | {
          profile?: StudentProfile;
          reviewedWeek?: number;
          doneTasks?: DailyTask[];
          missedTasks?: DailyTask[];
          currentNextWeek?: WeekPlan;
          studentNote?: string;
        }
      | undefined;

    if (!body?.profile || !body?.currentNextWeek || typeof body.reviewedWeek !== 'number') {
      res.status(400).json({ error: 'Missing weekly check-in details. Please reload and try again.' });
      return;
    }

    const validation = validateStudentProfile(body.profile);
    if (!validation.valid) {
      res.status(400).json({ error: 'Student profile is incomplete. Please update your profile first.' });
      return;
    }

    const result = await generateWeeklyReplan({
      profile: body.profile,
      reviewedWeek: body.reviewedWeek,
      doneTasks: Array.isArray(body.doneTasks) ? body.doneTasks : [],
      missedTasks: Array.isArray(body.missedTasks) ? body.missedTasks : [],
      currentNextWeek: body.currentNextWeek,
      studentNote: typeof body.studentNote === 'string' ? body.studentNote : '',
    });

    logServerEvent('CHECKIN_OK', { modelUsed: result.modelUsed });
    res.json(result);
  } catch (err) {
    const e = err as { status?: unknown; code?: unknown; message?: string };
    logServerEvent('CHECKIN_ERROR', { status: e?.status, code: e?.code, message: e?.message });
    const status = is503Error(err) ? 503 : isTimeoutError(err) ? 504 : 500;
    const friendlyMessage = extractFriendlyErrorMessage(err);
    res.status(status).json({ error: friendlyMessage });
  }
});

function readCliArg(flag: string): string | undefined {
  const prefix = `${flag}=`;
  for (let i = 2; i < process.argv.length; i += 1) {
    const arg = process.argv[i];
    if (arg === flag && i + 1 < process.argv.length) {
      return process.argv[i + 1];
    }
    if (arg.startsWith(prefix)) {
      return arg.slice(prefix.length);
    }
  }
  return undefined;
}

function resolveListenPort(): number {
  const cliPort = Number(readCliArg('--port'));
  if (Number.isInteger(cliPort) && cliPort > 0) {
    return cliPort;
  }

  const envPort = Number(process.env.PORT);
  const nginxPort = Number(process.env.NGINX_PORT);
  const defaultAppPort = Number(process.env.DEFAULT_APP_PORT) || 3000;

  if (Number.isInteger(envPort) && envPort > 0) {
    if (process.env.NODE_ENV !== 'production' && nginxPort > 0 && envPort === nginxPort) {
      return defaultAppPort;
    }
    return envPort;
  }

  return defaultAppPort;
}

function resolveListenHost(): string {
  return readCliArg('--host') || process.env.HOST || '0.0.0.0';
}

async function startServer() {
  const port = resolveListenPort();
  const host = resolveListenHost();
  const httpServer = http.createServer(app);
  let viteInstance: { middlewares: express.RequestHandler; close: () => Promise<void> } | null = null;

  if (process.env.NODE_ENV !== 'production') {
    let viteError: unknown = null;
    const viteReadyPromise = import('vite')
      .then(({ createServer: createViteServer }) =>
        createViteServer({
          server: {
            middlewareMode: true,
            hmr: process.env.DISABLE_HMR === 'true' ? false : { server: httpServer },
          },
          appType: 'spa',
        })
      )
      .then((vite) => {
        viteInstance = vite;
        return vite;
      })
      .catch((err) => {
        viteError = err;
        console.error('Failed to initialize Vite dev middleware:', err);
        throw err;
      });

    app.use(async (req, res, next) => {
      if (viteInstance) {
        viteInstance.middlewares(req, res, next);
        return;
      }
      if (viteError) {
        next(viteError);
        return;
      }
      try {
        const vite = await viteReadyPromise;
        vite.middlewares(req, res, next);
      } catch (err) {
        next(err);
      }
    });
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  await new Promise<void>((resolve, reject) => {
    httpServer.once('error', reject);
    httpServer.listen(port, host, () => {
      httpServer.off('error', reject);
      console.log(`PrepOS server listening on http://localhost:${port}`);
      resolve();
    });
  });

  const shutdown = () => {
    void (async () => {
      try {
        if (viteInstance) {
          await viteInstance.close();
        }
      } catch {
        // ignore close errors during shutdown
      }
      httpServer.close(() => {
        process.exit(0);
      });
      setTimeout(() => process.exit(0), 1500).unref();
    })();
  };

  process.once('SIGTERM', shutdown);
  process.once('SIGINT', shutdown);
}

startServer().catch((err) => {
  console.error('Failed to start PrepOS server:', err);
  process.exit(1);
});
