import { demoStats, validLogin, validYear } from '../../shared/stats.mjs';
import { cardSvg, STYLES, THEMES, SIZES } from '../../shared/card.mjs';
import { HttpError } from '../../server/github.mjs';
import { publicStats } from '../../server/public.mjs';

const headers = {
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer'
};
const json = (data, status = 200) => Response.json(data, { status, headers });
const bad = () => { throw new HttpError(400, 'Invalid request parameters.'); };

export function createHandler(load = publicStats, clock = () => new Date()) {
    const limits = new Map(), cache = new Map();
    let active = 0, windowMinute = -1;
    // Fixed windows per isolate. Cloudflare replaces CF-Connecting-IP at ingress.
    function limit(ip, now) {
        const minute = Math.floor(now / 60000);
        if (minute !== windowMinute) {
            limits.clear();
            windowMinute = minute;
        }
        if (!limits.has(ip) && limits.size >= 4096) throw new HttpError(429, 'Busy. Try again later.');
        const count = (limits.get(ip) ?? 0) + 1;
        limits.set(ip, count);
        if (count > 12) throw new HttpError(429, 'Try again in a minute.');
    }
    async function stats(login, year, now) {
        const key = login.toLowerCase() + ':' + year;
        const entry = cache.get(key);
        if (entry?.expires > now.getTime()) return entry.value;
        if (active >= 4) throw new HttpError(503, 'Busy. Try again later.');
        active++;
        try {
            const value = await load(login, year, now);
            cache.delete(key);
            if (cache.size >= 64) cache.delete(cache.keys().next().value);
            cache.set(key, { value, expires: now.getTime() + 900000 });
            return value;
        } finally { active--; }
    }
    return async ({ request }) => {
        try {
            if (request.method !== 'GET') return json({ error: 'GET only.' }, 405);
            if (request.url.length > 512 || request.body || Number(request.headers.get('content-length'))) bad();
            const { pathname, searchParams: q } = new URL(request.url);
            const card = ['/api/card', '/api/github/wrapped-card'].includes(pathname);
            const demo = pathname === '/api/demo';
            const simple = ['/api/config', '/api/health'].includes(pathname);
            if (!card && !demo && !simple && pathname !== '/api/stats') return json({ error: 'Unknown API route.' }, 404);
            const allowed = simple ? [] : demo ? ['year', 'variant'] : ['username', 'year'];
            if (card) allowed.push('style', 'theme', 'size');
            for (const key of q.keys()) if (!allowed.includes(key) || q.getAll(key).length !== 1) bad();
            const now = clock(), current = now.getUTCFullYear();
            if (simple) return json(pathname === '/api/health' ? { ok: true } :
                { year: current, sponsor: null, dataAvailable: true, activityAvailable: false });
            const raw = q.get('year') ?? String(current), year = Number(raw);
            if (!/^\d{4}$/.test(raw) || !validYear(year, now)) bad();
            if (demo) {
                const variant = q.get('variant') ?? '0';
                if (!['0', '1'].includes(variant)) bad();
                return json(demoStats(year, Number(variant), now));
            }
            const login = q.get('username');
            if (!validLogin(login)) bad();
            const style = q.get('style') ?? 'bento', size = q.get('size') ?? 'embed';
            const input = q.get('theme') ?? 'festival';
            const theme = /^\d$/.test(input) ? THEMES[Number(input)]?.id : input;
            if (!STYLES.includes(style) || !THEMES.some(t => t.id === theme) || !SIZES.some(s => s.id === size)) bad();
            limit(request.headers.get('CF-Connecting-IP') || 'unknown', now.getTime());
            const value = await stats(login, year, now);
            if (!card) return json(value);
            return new Response(cardSvg(value, style, theme, size), { headers: {
                ...headers, 'Content-Type': 'image/svg+xml; charset=utf-8',
                'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox"
            } });
        } catch (error) {
            return error instanceof HttpError ? json({ error: error.message }, error.status) :
                json({ error: 'Public profile unavailable.' }, 502);
        }
    };
}
export const onRequest = createHandler();
