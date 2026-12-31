import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import {
  handleDataRequest,
  handleHealthRequest,
  handleWidgetRequest,
  nodeRequestToWebRequest,
  sendWebResponseToNode,
} from './api/_lib/planner-api.mjs';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'planner-2027.json');

function plannerApiPlugin(): Plugin {
  return {
    name: 'planner-api-middleware',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const rawUrl = req.url || '/';
        const pathname = rawUrl.split('?')[0];
        if (pathname !== '/api/health' && pathname !== '/api/data' && pathname !== '/api/widget') {
          next();
          return;
        }

        try {
          const origin = `http://${req.headers.host || 'localhost:5173'}`;
          const webReq = await nodeRequestToWebRequest(req, origin);
          const opts = {
            allowLocalDiskFallback: true,
            dataFile: DATA_FILE,
          };
          const webRes =
            pathname === '/api/health'
              ? await handleHealthRequest(webReq, opts)
              : pathname === '/api/widget'
              ? await handleWidgetRequest(webReq, opts)
              : await handleDataRequest(webReq, opts);
          await sendWebResponseToNode(res, webRes);
        } catch (err) {
          const code = (err as { code?: string } | null)?.code;
          if (code === 'PAYLOAD_TOO_LARGE') {
            res.statusCode = 413;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.end(JSON.stringify({ ok: false, error: 'Payload exceeds maximum allowed size' }));
            return;
          }
          console.error('Vite dev API error:', err);
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(JSON.stringify({ ok: false, error: 'Internal server error' }));
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), plannerApiPlugin()],
  server: {
    port: 5173,
    open: false,
  },
});
