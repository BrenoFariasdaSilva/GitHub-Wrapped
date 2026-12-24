import { demoStats, validLogin, validYear } from '../../shared/stats.mjs';
import { avatarData } from '../../shared/avatar.mjs';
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

export function createHandler(load = publicStats, clock = () => new Date(), { queueMs = 4000, loadMs = 16000, fetchAvatar = avatarData } = {}) {
    const limits = new Map(), cache = new Map();
    const jobs = new Map();
    let windowMinute = -1;
    // Fixed windows per isolate. Cloudflare replaces CF-Connecting-IP at ingress.
    function limit(ip, now, card) {
        const minute = Math.floor(now / 60000);
        if (minute !== windowMinute) {
            limits.clear();
            windowMinute = minute;
        }
        if (!limits.has(ip) && limits.size >= 4096) throw new HttpError(429, 'Busy. Try again later.');
        const usage = limits.get(ip) ?? { cards: 0, profiles: 0, lookups: 0 };
        limits.set(ip, usage);
        // Both SVG routes share one allowance. Cold work remains capped across routes.
        if (++usage[card ? 'cards' : 'profiles'] > 12) throw new HttpError(429, 'Try again in a minute.');
        return usage;
    }
    // Map order reserves the first four slots. Keep timers and upstream I/O
    // in their owning request: a Worker request can disappear on disconnect.
    const busy = () => new HttpError(503, 'Busy. Try again later.');
    const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
    function expire() {
        const time = Date.now();
        for (const [key, job] of jobs) {
            if (job.deadline <= time) {
                job.error = busy();
                jobs.delete(key);
            }
        }
    }
    async function stats(login, year, now, usage) {
        const key = login.toLowerCase() + ':' + year;
        const entry = cache.get(key);
        if (entry?.expires > now.getTime()) return entry.value;
        expire();
        const existing = jobs.get(key);
        if (existing) {
            if (existing.followers >= 7) throw busy();
            existing.followers++;
            let interval = 50;
            while (jobs.get(key) === existing) {
                await pause(interval);
                interval = Math.min(interval * 2, 250);
                expire();
            }
            if ('error' in existing) throw existing.error;
            return existing.value;
        }
        if (jobs.size >= 8) throw busy();
        if (++usage.lookups > 12) throw new HttpError(429, 'Try again in a minute.');
        const job = { followers: 0, deadline: Date.now() + queueMs };
        jobs.set(key, job);
        let timer;
        try {
            while (jobs.get(key) === job && [...jobs.keys()].indexOf(key) >= 4) {
                await pause(50);
                expire();
            }
            if (jobs.get(key) !== job) throw busy();
            job.deadline = Date.now() + loadMs;
            const timeout = new Promise((_, reject) => {
                timer = setTimeout(() => reject(busy()), loadMs);
            });
            const value = await Promise.race([load(login, year, now), timeout]);
            if (jobs.get(key) !== job) throw busy();
            cache.delete(key);
            if (cache.size >= 64) cache.delete(cache.keys().next().value);
            cache.set(key, { value, expires: clock().getTime() + 900000 });
            job.value = value;
            return value;
        } catch (error) {
            job.error = error;
            throw error;
        } finally {
            clearTimeout(timer);
            if (jobs.get(key) === job) jobs.delete(key);
        }
    }
    return async ({ request }) => {
        try {
            if (request.method !== 'GET') return json({ error: 'GET only.' }, 405);
            if (request.url.length > 512 || request.body || Number(request.headers.get('content-length'))) bad();
            const { pathname, searchParams: q } = new URL(request.url);
            const card = ['/api/card', '/api/github/wrapped-card'].includes(pathname);
            const demo = pathname === '/api/demo';
            const avatar = pathname === '/api/avatar';
            const simple = ['/api/config', '/api/health'].includes(pathname);
            if (!card && !avatar && !demo && !simple && pathname !== '/api/stats') return json({ error: 'Unknown API route.' }, 404);
            const allowed = simple ? [] : avatar ? ['username'] : demo ? ['year', 'variant'] : ['username', 'year'];
            if (card) allowed.push('style', 'theme', 'size');
            for (const key of q.keys()) if (!allowed.includes(key) || q.getAll(key).length !== 1) bad();
            const now = clock(), current = now.getUTCFullYear();
            if (simple) return json(pathname === '/api/health' ? { ok: true } :
                { year: current, sponsor: null, dataAvailable: true, activityAvailable: false });
            if (avatar) {
                const login = q.get('username');
                if (!validLogin(login)) bad();
                limit(request.headers.get('CF-Connecting-IP') || 'unknown', now.getTime(), false);
                return json({ avatar: await fetchAvatar({ avatarUrl: `https://github.com/${login}.png?size=120` }) });
            }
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
            const usage = limit(request.headers.get('CF-Connecting-IP') || 'unknown', now.getTime(), card);
            const value = await stats(login, year, now, usage);
            if (!card) return json(value);
            return new Response(cardSvg(value, style, theme, size, await fetchAvatar(value.profile)), { headers: {
                ...headers, 'Content-Type': 'image/svg+xml; charset=utf-8',
                'Cache-Control': 'private, max-age=300',
                'Content-Security-Policy': "default-src 'none'; img-src data:; style-src 'unsafe-inline'; sandbox"
            } });
        } catch (error) {
            return error instanceof HttpError ? json({ error: error.message }, error.status) :
                json({ error: 'Public profile unavailable.' }, 502);
        }
    };
}
export const onRequest = createHandler();
