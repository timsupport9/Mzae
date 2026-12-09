import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import type { ViteDevServer } from 'vite';
import { getDB } from './server/store.ts';
import { createApiRouter } from './server/routes/index.ts';

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

function ensureRuntimeDirs() {
  const dataDir = path.resolve(process.cwd(), 'data');
  const uploadsDir = path.resolve(
    process.cwd(),
    process.env.STORAGE_DIR || path.join('data', 'uploads')
  );
  const avatarsDir = path.resolve(process.cwd(), 'public', 'uploads', 'avatars');

  for (const dir of [dataDir, uploadsDir, avatarsDir]) {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }
}

async function startServer() {
  ensureRuntimeDirs();

  // Initialise JSON/SQLite store and seed demo accounts
  getDB();

  const app = express();
  app.set('trust proxy', 1);
  const server = http.createServer(app);

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    next();
  });

  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      port: PORT,
      env: isProduction ? 'production' : 'development',
      time: new Date().toISOString(),
    });
  });

  app.get('/healthz', (_req, res) => {
    res.json({
      ok: true,
      port: PORT,
      env: isProduction ? 'production' : 'development',
    });
  });

  // Full ExpertHub API
  app.use('/api', createApiRouter());

  // Static public assets (uploads, zips, etc.)
  const publicDir = path.resolve(process.cwd(), 'public');
  if (fs.existsSync(publicDir)) {
    app.use(express.static(publicDir, { index: false, maxAge: isProduction ? '1h' : 0 }));
  }

  if (!isProduction) {
    // Dev: Vite middleware + HMR on the same HTTP server
    let viteInstance: ViteDevServer | null = null;
    const viteInitPromise = import('vite')
      .then(({ createServer: createViteServer }) =>
        createViteServer({
          server: {
            middlewareMode: true,
            hmr: process.env.DISABLE_HMR === 'true' ? false : { server },
          },
          appType: 'spa',
        })
      )
      .then((vite) => {
        viteInstance = vite;
        return vite;
      });

    app.use(async (req, res, next) => {
      try {
        const vite = viteInstance || (await viteInitPromise);
        vite.middlewares(req, res, next);
      } catch (err) {
        next(err);
      }
    });
  } else {
    // Production: serve Vite build output
    const distDir = path.resolve(process.cwd(), 'dist');

    if (!fs.existsSync(distDir)) {
      console.error(
        '[ExpertHub] dist/ not found. Run "npm run build" before starting in production.'
      );
      app.get('/{*splat}', (_req, res) => {
        res
          .status(503)
          .type('html')
          .send(
            '<!doctype html><html><body style="font-family:sans-serif;padding:2rem">' +
              '<h1>ExpertHub build missing</h1>' +
              '<p>Run <code>npm run build</code> then restart the server.</p>' +
              '<p>API health: <a href="/healthz">/healthz</a></p>' +
              '</body></html>'
          );
      });
    } else {
      app.use(express.static(distDir, { maxAge: '1h', index: false }));

      // SPA fallback — all non-API routes serve index.html
      app.get('/{*splat}', (req, res, next) => {
        if (req.path.startsWith('/api')) return next();
        const indexPath = path.join(distDir, 'index.html');
        if (!fs.existsSync(indexPath)) {
          res.status(503).json({ error: 'index.html missing from dist/' });
          return;
        }
        res.sendFile(indexPath);
      });
    }
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(
      `ExpertHub listening on http://0.0.0.0:\( {PORT} ( \){isProduction ? 'production' : 'development'})`
    );
  });
}

startServer().catch((err) => {
  console.error('Failed to start ExpertHub server:', err);
  process.exit(1);
});
