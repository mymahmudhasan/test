import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import server from './dist/server/server.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
try {
  process.loadEnvFile(path.join(__dirname, '.env'));
} catch (e) {}
const CLIENT_DIR = path.join(__dirname, 'dist', 'client');
const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || '0.0.0.0';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
  '.txt': 'text/plain',
  '.xml': 'application/xml',
};

// Safe static file server
function serveStatic(reqPath) {
  // Prevent path traversal
  const safePath = path.normalize(reqPath).replace(/^(\.\.[\/\\])+/, '');
  const filePath = path.join(CLIENT_DIR, safePath);
  if (!filePath.startsWith(CLIENT_DIR)) return null;

  try {
    const stats = fs.statSync(filePath);
    if (stats.isFile()) {
      const ext = path.extname(filePath).toLowerCase();
      const contentType = MIME_TYPES[ext] || 'application/octet-stream';
      return { filePath, stats, contentType };
    }
  } catch {}
  return null;
}

const httpServer = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    
    // 0. High-performance Health Check (zero-overhead, no SSR bypass)
    if (url.pathname === '/health' && (req.method === 'GET' || req.method === 'HEAD')) {
      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.end(JSON.stringify({
        status: 'healthy',
        timestamp: new Date().toISOString(),
        uptime_seconds: Math.floor(process.uptime()),
        pid: process.pid,
        instance_port: PORT,
        version: process.env.APP_VERSION || 'v2.1.0'
      }));
      return;
    }

    // 1. Try static assets first
    if (req.method === 'GET' || req.method === 'HEAD') {
      const staticFile = serveStatic(url.pathname);
      if (staticFile) {
        // Cache static assets aggressively (hashed filenames in assets/ have 1y cache)
        if (url.pathname.startsWith('/assets/')) {
          res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        } else if (/\.(ico|png|jpg|jpeg|webp|avif|svg|pdf)$/i.test(url.pathname)) {
          res.setHeader('Cache-Control', 'public, max-age=2592000, no-transform');
        } else {
          res.setHeader('Cache-Control', 'public, max-age=86400');
        }
        res.setHeader('Content-Type', staticFile.contentType);
        res.setHeader('Content-Length', staticFile.stats.size);
        if (req.method === 'HEAD') {
          res.end();
          return;
        }
        fs.createReadStream(staticFile.filePath).pipe(res);
        return;
      }
    }

    // 2. Self-Hosted Supabase Storage Handler
    const UPLOADS_DIR = path.join(__dirname, 'uploads');
    if (url.pathname === '/storage/v1/bucket' && req.method === 'GET') {
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify([
        { id: 'branding', name: 'branding', public: true },
        { id: 'avatars', name: 'avatars', public: true }
      ]));
      return;
    }

    if (url.pathname.startsWith('/storage/v1/object/public/')) {
      const relPath = url.pathname.replace('/storage/v1/object/public/', '');
      const safeRelPath = path.normalize(relPath).replace(/^(\.\.[\/\\])+/, '');
      const filePath = path.join(UPLOADS_DIR, safeRelPath);
      if (filePath.startsWith(UPLOADS_DIR) && fs.existsSync(filePath)) {
        const ext = path.extname(filePath).toLowerCase();
        const contentType = MIME_TYPES[ext] || 'application/octet-stream';
        res.setHeader('Content-Type', contentType);
        res.setHeader('Cache-Control', 'public, max-age=2592000');
        fs.createReadStream(filePath).pipe(res);
        return;
      } else {
        res.statusCode = 404;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ statusCode: '404', error: 'Not Found', message: 'The resource was not found' }));
        return;
      }
    }

    if (url.pathname.startsWith('/storage/v1/object/') && (req.method === 'POST' || req.method === 'PUT')) {
      const cleanPath = url.pathname.replace('/storage/v1/object/', '');
      const safePath = path.normalize(cleanPath).replace(/^(\.\.[\/\\])+/, '');
      const targetPath = path.join(UPLOADS_DIR, safePath);

      if (!targetPath.startsWith(UPLOADS_DIR)) {
        res.statusCode = 400;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ error: 'Invalid path' }));
        return;
      }

      fs.mkdirSync(path.dirname(targetPath), { recursive: true });

      const chunks = [];
      for await (const chunk of req) {
        chunks.push(chunk);
      }
      let bodyBuffer = Buffer.concat(chunks);

      const contentType = req.headers['content-type'] || '';
      if (contentType.includes('multipart/form-data')) {
        const boundary = contentType.split('boundary=')[1];
        if (boundary) {
          const boundaryBuf = Buffer.from('--' + boundary);
          const startIdx = bodyBuffer.indexOf(boundaryBuf);
          if (startIdx !== -1) {
            const headerEnd = bodyBuffer.indexOf('\r\n\r\n', startIdx);
            if (headerEnd !== -1) {
              const nextBoundary = bodyBuffer.indexOf(boundaryBuf, headerEnd + 4);
              if (nextBoundary !== -1) {
                bodyBuffer = bodyBuffer.subarray(headerEnd + 4, nextBoundary - 2);
              }
            }
          }
        }
      }

      fs.writeFileSync(targetPath, bodyBuffer);

      const parts = cleanPath.split('/');
      const bucket = parts[0];
      const filePart = parts.slice(1).join('/');

      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({
        Key: `${bucket}/${filePart}`,
        Id: filePart,
        path: filePart,
        fullPath: `${bucket}/${filePart}`
      }));
      return;
    }

    // 3. Delegate to TanStack Start SSR handler
    const headers = new Headers();
    for (const [key, val] of Object.entries(req.headers)) {
      if (val !== undefined) {
        if (Array.isArray(val)) {
          for (const v of val) headers.append(key, v);
        } else {
          headers.set(key, val);
        }
      }
    }

    // Construct Web Request
    const fullUrl = `http://${req.headers.host || '127.0.0.1:3000'}${req.url}`;
    let body = undefined;
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      body = req;
    }

    const webRequest = new Request(fullUrl, {
      method: req.method,
      headers,
      body,
      // @ts-ignore
      duplex: body ? 'half' : undefined,
    });

    const webResponse = await server.fetch(webRequest, process.env, {});

    // Write back response
    res.statusCode = webResponse.status;
    webResponse.headers.forEach((val, key) => {
      res.setHeader(key, val);
    });

    if (webResponse.body) {
      const reader = webResponse.body.getReader();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        res.write(value);
      }
    }
    res.end();
  } catch (err) {
    console.error('SSR Request Error:', err);
    if (!res.headersSent) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.end('Internal Server Error');
    }
  }
});

httpServer.listen(PORT, HOST, () => {
  console.log(`[AuraTrade AI] Production SSR Server listening on http://${HOST}:${PORT}`);
});
