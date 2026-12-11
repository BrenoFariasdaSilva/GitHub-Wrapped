import { createServer } from 'node:http';
import { createReadStream, existsSync, realpathSync, statSync } from 'node:fs';
import { resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { HttpError } from './github.mjs';

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.ico': 'image/x-icon', '.woff2': 'font/woff2' };

export function createApp({ root = resolve('dist/git-wrapped/browser') } = {}) {
    const json = (res, status, data) => {
        res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
        res.end(JSON.stringify(data));
    };
    return createServer((req, res) => {
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
        res.setHeader('X-Frame-Options', 'DENY');
        try {
            const url = new URL(req.url ?? '/', 'http://localhost');
            const pathname = url.pathname;
            if (pathname === '/api/health' && req.method === 'GET') return json(res, 200, { ok: true });
            if (pathname.startsWith('/api/')) throw new HttpError(404, 'API route not found.');
            if (req.method !== 'GET' && req.method !== 'HEAD') throw new HttpError(405, 'Method not allowed.');
            const decoded = decodeURIComponent(pathname);
            const base = realpathSync(root);
            const candidate = resolve(base, '.' + decoded);
            if (candidate !== base && !candidate.startsWith(base + sep)) throw new HttpError(403, 'Forbidden.');
            const file = existsSync(candidate) && statSync(candidate).isFile() ? candidate : extname(decoded) ? null : resolve(base, 'index.html');
            if (!file || !existsSync(file)) throw new HttpError(404, 'Build the Angular app with npm run build, or use npm start in development.');
            const real = realpathSync(file);
            if (real !== base && !real.startsWith(base + sep)) throw new HttpError(403, 'Forbidden.');
            res.writeHead(200, { 'Content-Type': MIME[extname(file)] ?? 'application/octet-stream', 'Cache-Control': file.endsWith('index.html') ? 'no-cache' : 'public, max-age=3600' });
            if (req.method === 'HEAD') return res.end();
            createReadStream(real).on('error', () => res.destroy()).pipe(res);
        } catch (error) {
            if (res.headersSent) return res.destroy();
            json(res, error instanceof HttpError ? error.status : 500, { error: error instanceof HttpError ? error.message : 'Unexpected server error.' });
        }
    });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    const port = Number(process.env.PORT ?? 3000);
    createApp().listen(port, () => console.log(`Git Wrapped API: http://localhost:${port}`));
}
