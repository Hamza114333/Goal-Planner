import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  handleDataRequest,
  handleHealthRequest,
  handleWidgetRequest,
  nodeRequestToWebRequest,
  sendWebResponseToNode,
} from './api/_lib/planner-api.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT ?? 4173);
const HOST = process.env.HOST || '127.0.0.1';
const DIST_DIR = path.resolve(process.env.DIST_DIR || path.join(__dirname, 'dist'));
const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(__dirname, 'data'));
const DATA_FILE = path.join(DATA_DIR, 'planner-2027.json');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon',
  '.apk': 'application/vnd.android.package-archive',
};

const server = http.createServer(async (req, res) => {
  const origin = `http://${req.headers.host || `${HOST}:${PORT}`}`;
  const url = new URL(req.url || '/', origin);

  if (url.pathname === '/api/health' || url.pathname === '/api/data' || url.pathname === '/api/widget') {
    try {
      const webReq = await nodeRequestToWebRequest(req, origin);
      const handlerOpts = {
        allowLocalDiskFallback: true,
        dataFile: DATA_FILE,
      };
      const webRes =
        url.pathname === '/api/health'
          ? await handleHealthRequest(webReq, handlerOpts)
          : url.pathname === '/api/widget'
          ? await handleWidgetRequest(webReq, handlerOpts)
          : await handleDataRequest(webReq, handlerOpts);
      await sendWebResponseToNode(res, webRes);
    } catch (err) {
      if (err && err.code === 'PAYLOAD_TOO_LARGE') {
        res.writeHead(413, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ ok: false, error: 'Payload exceeds maximum allowed size' }));
        return;
      }
      console.error('Local server API error:', err?.code || err?.message || err);
      res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: false, error: 'Internal server error' }));
    }
    return;
  }

  let filePath = path.join(DIST_DIR, url.pathname === '/' ? 'index.html' : url.pathname);
  const resolved = path.resolve(filePath);
  if (!resolved.startsWith(DIST_DIR)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  if (!fs.existsSync(resolved) || fs.statSync(resolved).isDirectory()) {
    filePath = path.join(DIST_DIR, 'index.html');
  } else {
    filePath = resolved;
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  const headers = { 'Content-Type': contentType };
  if (url.pathname === '/sw.js') {
    headers['Cache-Control'] = 'no-cache, no-store, must-revalidate';
  }
  if (ext === '.apk') {
    headers['Content-Disposition'] = `attachment; filename="${path.basename(filePath)}"`;
  }

  try {
    const content = fs.readFileSync(filePath);
    res.writeHead(200, headers);
    res.end(content);
  } catch {
    res.writeHead(404);
    res.end('Not Found');
  }
});

server.listen(PORT, HOST, () => {
  const addr = server.address();
  const actualPort = typeof addr === 'object' && addr ? addr.port : PORT;
  console.log(`\n  2027 Planner running at http://${HOST}:${actualPort}`);
  console.log(`  Data file (when MONGODB_URI unset): ${DATA_FILE}\n`);
});
