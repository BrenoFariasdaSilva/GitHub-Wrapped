import { createServer } from 'node:http';
import { createReadStream, existsSync, realpathSync, statSync } from 'node:fs';
import { resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createProvider, HttpError } from './github.mjs';
import { createActivity } from './activity.mjs';
import { validLogin, validYear, demoStats } from '../shared/stats.mjs';
import { avatarData } from '../shared/avatar.mjs';
import { cardSvg, STYLES, THEMES, SIZES } from '../shared/card.mjs';

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.ico': 'image/x-icon', '.woff2': 'font/woff2' };

export function createApp({ provider = createProvider(), activity = createActivity({ directory: process.env.DATA_DIR || '' }), root = resolve('dist/git-wrapped/browser'), clock = () => new Date(), fetchAvatar = avatarData } = {}) {
    const limits = new Map();
    const json = (res, status, data) => {
        res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
        res.end(JSON.stringify(data));
    };
    const params = url => {
        const login = url.searchParams.get('username') ?? '';
        const year = Number(url.searchParams.get('year') ?? clock().getUTCFullYear());
        if (!validLogin(login) || !validYear(year, clock())) throw new HttpError(400, 'Enter a valid GitHub username and year.');
        return { login, year };
    };
    const sponsor = () => {
        const name = process.env.SPONSOR_NAME, raw = process.env.SPONSOR_URL;
        try {
            const parsed = new URL(raw);
            return name && parsed.protocol === 'https:' && parsed.hostname && !parsed.username && !parsed.password ? { name, url: raw } : null;
        }
        catch { return null; }
    };
    const rate = req => {
        const key = req.socket.remoteAddress ?? 'unknown', now = Date.now();
        if (limits.size > 10000) for (const [k, v] of limits) if (v.until < now) limits.delete(k);
        if (limits.size > 10000 && !limits.has(key)) throw new HttpError(429, 'Server busy.');
        let value = limits.get(key);
        if (!value || value.until < now) { value = { until: now + 60000, count: 0 }; limits.set(key, value); }
        if (++value.count > 60) throw new HttpError(429, 'Too many requests. Try again in a minute.');
    };
    const body = async req => {
        if (!/^application\/json(?:\s*;|\s*$)/i.test(String(req.headers['content-type'] ?? ''))) throw new HttpError(415, 'Expected JSON.');
        const chunks = [];
        let bytes = 0;
        for await (const chunk of req) {
            bytes += chunk.length;
            if (bytes > 4096) throw new HttpError(413, 'Request too large.');
            chunks.push(chunk);
        }
        try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); }
        catch { throw new HttpError(400, 'Invalid JSON.'); }
    };
    return createServer(async (req, res) => {
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
        res.setHeader('X-Frame-Options', 'DENY');
        try {
            const url = new URL(req.url ?? '/', 'http://localhost');
            const pathname = url.pathname;
            if (pathname === '/api/health' && req.method === 'GET') return json(res, 200, { ok: true });
            if (pathname.startsWith('/api/')) rate(req);
            if (pathname === '/api/config' && req.method === 'GET') return json(res, 200, { year: clock().getUTCFullYear(), sponsor: sponsor(), activityAvailable: true, dataAvailable: Boolean(process.env.GITHUB_TOKEN) });
            if (pathname === '/api/avatar' && req.method === 'GET') {
                const login = url.searchParams.get('username');
                if (!validLogin(login) || [...url.searchParams.keys()].some(key => key !== 'username') || url.searchParams.getAll('username').length !== 1) throw new HttpError(400, 'Invalid username.');
                return json(res, 200, { avatar: await fetchAvatar({ avatarUrl: `https://github.com/${login}.png?size=120` }) });
            }
            if (pathname === '/api/stats' && req.method === 'GET') {
                const { login, year } = params(url);
                return json(res, 200, await provider(login, year));
            }
            if (pathname === '/api/demo' && req.method === 'GET') {
                const year = Number(url.searchParams.get('year') ?? clock().getUTCFullYear());
                if (!validYear(year, clock())) throw new HttpError(400, 'Invalid year.');
                return json(res, 200, demoStats(year, url.searchParams.get('variant') === '1' ? 1 : 0, clock()));
            }
            if (pathname === '/api/activity' && req.method === 'GET') return json(res, 200, activity.snapshot(url.searchParams.get('period') ?? '7d'));
            if (pathname === '/api/activity' && req.method === 'POST') {
                const input = await body(req);
                if (!input || !validLogin(input.login) || !validYear(input.year, clock()) || typeof input.publicFeed !== 'boolean') throw new HttpError(400, 'Invalid activity.');
                const verified = await provider(input.login, input.year);
                const agent = String(req.headers['user-agent'] ?? '');
                const header = process.env.COUNTRY_HEADER?.toLowerCase();
                activity.record({ login: verified.profile.login, year: input.year, publicFeed: input.publicFeed, source: input.source, device: agent ? /mobile|android|iphone/i.test(agent) ? 'Mobile' : 'Desktop' : 'Unknown', country: header ? String(req.headers[header] ?? 'Unknown') : 'Unknown' });
                return json(res, 201, { ok: true });
            }
            if ((pathname === '/api/card' || pathname === '/api/github/wrapped-card') && req.method === 'GET') {
                const { login, year } = params(url);
                const style = url.searchParams.get('style') ?? 'bento';
                const themeInput = url.searchParams.get('theme') ?? 'festival';
                const theme = /^\d$/.test(themeInput) ? THEMES[Number(themeInput)]?.id : themeInput;
                const size = url.searchParams.get('size') ?? 'embed';
                if (!STYLES.includes(style) || !THEMES.some(item => item.id === theme) || !SIZES.some(item => item.id === size)) throw new HttpError(400, 'Invalid card options.');
                const stats = await provider(login, year);
                const svg = cardSvg(stats, style, theme, size, await fetchAvatar(stats.profile));
                res.writeHead(200, { 'Content-Type': 'image/svg+xml; charset=utf-8', 'Cache-Control': 'public, max-age=900', 'Content-Security-Policy': "default-src 'none'; img-src data:; style-src 'unsafe-inline'; sandbox" });
                return res.end(svg);
            }
            if (pathname.startsWith('/api/')) throw new HttpError(404, 'API route not found.');
            if (req.method !== 'GET' && req.method !== 'HEAD') throw new HttpError(405, 'Method not allowed.');
            let decoded;
            try { decoded = decodeURIComponent(pathname); }
            catch { throw new HttpError(400, 'Invalid path.'); }
            if (decoded.split('/').some(segment => segment.startsWith('.'))) throw new HttpError(403, 'Forbidden.');
            if (!existsSync(root)) throw new HttpError(404, 'Build the Angular app with npm run build, or use npm start in development.');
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
