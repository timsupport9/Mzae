import express from 'express';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createServer as createViteServer, type ViteDevServer } from 'vite';
import { getDB } from './server/store.ts';
import { createApiRouter } from './server/routes.ts';

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

async function startServer() {
  // Ensure JSON datastore exists and seed accounts are initialized
  getDB();

  const app = express();
  const server = http.createServer(app);

  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, port: PORT, env: isProduction ? 'production' : 'development' });
  });

  // Mount full ExpertHub API
  app.use('/api', createApiRouter());

  // Serve generated/static assets in public/ (including legacy.html, js/, css/, experthub-complete.zip)
  const publicDir = path.resolve(process.cwd(), 'public');
  if (fs.existsSync(publicDir)) {
    app.use(express.static(publicDir, { index: false }));
  }

  let viteInstance: ViteDevServer | null = null;
  let viteInitPromise: Promise<ViteDevServer> | null = null;

  if (!isProduction) {
    // Bind Vite middleware asynchronously so port 3000 is open immediately for readiness checks,
    // and attach HMR (when enabled) to the same HTTP server to avoid port 24678 conflicts on restarts.
    viteInitPromise = createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR === 'true' ? false : { server },
      },
      appType: 'spa',
    }).then((vite) => {
      viteInstance = vite;
      return vite;
    });

    app.use(async (req, res, next) => {
      try {
        const vite = viteInstance || (await viteInitPromise!);
        vite.middlewares(req, res, next);
      } catch (err) {
        next(err);
      }
    });
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('/{*splat}', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`ExpertHub server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start ExpertHub server:', err);
  process.exit(1);
});
