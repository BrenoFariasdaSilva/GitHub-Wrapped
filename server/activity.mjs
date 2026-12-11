import { mkdirSync, readFileSync, writeFileSync, renameSync } from 'node:fs';
import { join } from 'node:path';
import { validLogin } from '../shared/stats.mjs';
const DAY = 86400000, KEEP = 30 * DAY;
export function createActivity({ directory = '', clock = Date.now } = {}) {
    let events = [], total = 0;
    const path = directory ? join(directory, 'activity.json') : '';
    if (path) {
        mkdirSync(directory, { recursive: true });
        try {
            const data = JSON.parse(readFileSync(path, 'utf8'));
            events = Array.isArray(data.events) ? data.events : [];
            total = Number.isSafeInteger(data.total) ? data.total : 0;
        }
        catch (e) {
            if (e.code !== 'ENOENT')
                throw e;
        }
    }
    function prune() { const min = clock() - KEEP; events = events.filter(e => e.at >= min).slice(-20000); }
    function save(nextEvents, nextTotal) { if (path) {
        writeFileSync(path + '.tmp', JSON.stringify({ total: nextTotal, events: nextEvents }), { mode: 0o600 });
        renameSync(path + '.tmp', path);
    } }
    function record({ login, year, publicFeed, device = 'Unknown', source = 'Direct', country = 'Unknown' }) {
        prune();
        const e = { at: clock(), year, login: publicFeed && validLogin(login) ? login : null, device: ['Mobile', 'Desktop', 'Unknown'].includes(device) ? device : 'Unknown', source: ['Direct', 'Shared link', 'Featured', 'Compare'].includes(source) ? source : 'Direct', country: /^[A-Z]{2}$/.test(country) ? country : 'Unknown' };
        const nextEvents = [...events, e].filter(item => item.at >= clock() - KEEP).slice(-20000);
        const nextTotal = total + 1;
        save(nextEvents, nextTotal);
        events = nextEvents;
        total = nextTotal;
    }
    function snapshot(period = '7d') {
        prune();
        const from = clock() - ({ '1d': DAY, '7d': 7 * DAY, '30d': 30 * DAY }[period] ?? 7 * DAY), filtered = events.filter(e => e.at >= from);
        const group = k => Object.entries(filtered.reduce((a, e) => (a[e[k]] = (a[e[k]] ?? 0) + 1, a), Object.create(null))).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
        return { total, count: filtered.length, countries: group('country'), sources: group('source'), devices: group('device'), recent: events.filter(e => e.login).slice(-20).reverse().map(({ login, year, at }) => ({ login, year, at })), active: events.filter(e => e.at >= clock() - 300000).length };
    }
    return { record, snapshot };
}
