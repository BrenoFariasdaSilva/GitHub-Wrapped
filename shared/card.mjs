import { fmt, compact } from './stats.mjs';
export const THEMES = [
    { id: 'festival', name: 'Festival on ink', bg: '#161711', panel: '#26291e', fg: '#f5f4e8', muted: '#b2b49e', accent: '#dafa75', second: '#f59cb5', third: '#fbd371' },
    { id: 'green', name: 'Commit green', bg: '#092b21', panel: '#123e30', fg: '#e9f9e9', muted: '#a9cbb6', accent: '#9df09a', second: '#f0d675', third: '#70c9a1' },
    { id: 'lime', name: 'Ink × lime', bg: '#dafa75', panel: '#c5e95f', fg: '#151b10', muted: '#405026', accent: '#203a25', second: '#ff89ae', third: '#f8edb2' },
    { id: 'graphite', name: 'Graphite', bg: '#11131c', panel: '#222532', fg: '#f1f0fa', muted: '#a4a8bb', accent: '#b4a4ff', second: '#6ee2c2', third: '#eac17c' },
    { id: 'sunset', name: 'Sunset', bg: '#47233f', panel: '#633451', fg: '#fff3ea', muted: '#e3b5cf', accent: '#ffb06f', second: '#ff80b2', third: '#ffde9b' }
];
export const STYLES = ['bento', 'poster', 'headline', 'og'];
export const SIZES = [{ id: 'story', name: 'Story', ratio: '9:16', width: 1080, height: 1920 }, { id: 'square', name: 'Square', ratio: '1:1', width: 1080, height: 1080 }, { id: 'wide', name: 'Wide', ratio: '4:3', width: 1200, height: 900 }, { id: 'embed', name: 'Embed', ratio: '40:21', width: 1200, height: 630 }];
export const escapeXml = (v) => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));
const pick = (list, key, def) => list.find(x => x.id === key) ?? list[def];
const initials = (s) => (s.profile.name || s.profile.login).split(/[\s-]+/).map(w => Array.from(w)[0]).slice(0, 2).join('').toUpperCase() || 'G';
const trim = (s, n) => String(s).length > n ? String(s).slice(0, n - 1) + '…' : String(s);
export function cardSvg(s, style = 'bento', theme = 'festival', size = 'story', avatar = '') {
    const t = pick(THEMES, theme, 0), dims = pick(SIZES, size, 0), W = dims.width, H = dims.height;
    const w = 600, h = H / W * w, p = 32, inner = w - 2 * p;
    const label = style === 'headline' ? 'HEADLINE' : style === 'poster' ? 'POSTER' : style === 'og' ? 'CLASSIC' : 'BENTO';
    const out = [];
    const rect = (x, y, width, height, fill, rx = 0, opacity = 1) => out.push(`<rect x="${x}" y="${y}" width="${Math.max(0, width)}" height="${Math.max(0, height)}" rx="${rx}" fill="${fill}" opacity="${opacity}"/>`);
    const text = (x, y, value, sz = 16, fill = t.fg, weight = 600, anchor = 'start') => out.push(`<text x="${x}" y="${y}" font-family="Arial,Helvetica,sans-serif" font-size="${sz}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}">${escapeXml(value)}</text>`);
    const line = (x, y, x2, y2) => out.push(`<path d="M${x} ${y}L${x2} ${y2}" stroke="${t.muted}" stroke-opacity=".28"/>`);
    const stat = (x, y, ww, hh, k, v, accent = t.fg) => { rect(x, y, ww, hh, t.panel, Math.min(12, hh * .16)); const pad = hh < 55 ? 9 : 14; const value = trim(v, ww < 180 ? 16 : 24); text(x + pad, y + Math.min(26, hh * .30), k, Math.min(14, hh * .23), t.muted, 600); const fs = Math.min(hh * .41, ww < 180 ? 30 : 44, (ww - 2 * pad) / (Math.max(1, value.length) * .57)); text(x + pad, y + Math.min(hh - 9, hh * .56 + fs * .38), value, fs, accent, 800); };
    const heat = (x, y, ww, hh) => { const first = s.days[0]; if (!first)
        return; const offset = first.weekday, max = Math.max(1, ...s.days.map(d => d.count)); const gap = 2, cell = Math.min((ww - 53 * gap) / 54, (hh - 6 * gap) / 7); for (let i = 0; i < s.days.length; i++) {
        const d = s.days[i], col = Math.floor((i + offset) / 7), row = (i + offset) % 7;
        rect(x + col * (cell + gap), y + row * (cell + gap), cell, cell, d.count ? t.accent : t.muted, Math.min(2, cell * .2), d.count ? 0.25 + 0.75 * Math.sqrt(d.count / max) : 0.16);
    } };
    rect(0, 0, w, h, t.bg);
    for (let x = 0; x < w; x += 32)
        line(x, 0, x, h);
    for (let y = 0; y < h; y += 32)
        line(0, y, w, y);
    rect(0, 0, w, h, t.bg, 0, .65);
    rect(p, p, 40, 40, t.accent, 20);
    text(p + 20, p + 26, initials(s), 15, t.bg, 800, 'middle');
    if (/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(avatar)) {
        out.push(`<defs><clipPath id="avatar-clip"><circle cx="${p+20}" cy="${p+20}" r="20"/></clipPath></defs><image x="${p}" y="${p}" width="40" height="40" preserveAspectRatio="xMidYMid slice" clip-path="url(#avatar-clip)" href="${avatar}"/>`);
    }
    text(p + 52, p + 16, `@${trim(s.profile.login, 30)}`, 18, t.fg, 800);
    text(p + 52, p + 35, `${s.year} · YEAR IN CODE`, 10, t.muted, 600);
    text(w - p, p + 15, label, 10, t.muted, 700, 'end');
    text(w - p, p + 33, s.demo ? 'DEMO DATA' : 'UNOFFICIAL', 10, t.muted, 700, 'end');
    const bottom = h - 28, y = 90, available = bottom - y - 14;
    const tall = available > 580;
    if (size === 'embed') {
        const heroW = inner * .45, heroH = available - 2;
        rect(p, y, heroW, heroH, style === 'og' ? t.panel : t.accent, 14);
        const hc = style === 'og' ? t.fg : t.bg;
        text(p + 15, y + 24, 'GITHUB CONTRIBUTIONS', 11, hc, 700);
        text(p + 15, y + 82, fmt(s.total), Math.min(55, (heroW - 30) / (Math.max(1, fmt(s.total).length) * .59)), hc, 900);
        heat(p + 15, y + 106, heroW - 30, 40);
        text(p + 15, y + heroH - 16, trim(s.power, 22), 17, hc, 800);
        const x = p + heroW + 9, ww = (inner - heroW - 9 - 5) / 2, row = (heroH - 10) / 3;
        const v = [['Longest streak', `${s.longestStreak} days`], ['Stars', compact(s.stars)], ['Best month', s.bestMonth.name], ['Best day', s.bestDay.name], ['Top language', s.languages[0]?.name ?? '—'], ['Active days', fmt(s.activeDays)]];
        v.forEach(([k, val], i) => stat(x + (i % 2) * (ww + 5), y + Math.floor(i / 2) * (row + 5), ww, row, k, val, i % 2 ? t.second : t.fg));
    }
    else if (style === 'headline') {
        const hero = Math.min(available * .45, 290);
        text(p, y + 22, 'THIS YEAR I SHIPPED', 13, t.muted, 700);
        text(p, y + hero * .68, fmt(s.total), Math.min(105, hero * .55, inner / (Math.max(1, fmt(s.total).length) * .59)), t.accent, 900);
        text(p, y + hero - 8, 'GitHub contributions', Math.min(30, hero * .22), t.fg, 800);
        const top = y + hero + 10, row = (bottom - top - 16) / 3;
        const v = [['Longest streak', `${s.longestStreak} days`], ['Stars', compact(s.stars)], ['Best month', s.bestMonth.name], ['Best day', s.bestDay.name], ['Top language', s.languages[0]?.name ?? '—'], ['Power level', s.power]];
        v.forEach(([k, val], i) => stat(p + (i % 2) * (inner / 2 + 4), top + Math.floor(i / 2) * (row + 4), inner / 2 - 4, row, k, val, i === 5 ? t.second : t.fg));
    }
    else if (style === 'poster') {
        const hero = available * .32;
        text(p, y + 17, 'MY ' + s.year + ' / THE YEAR IN CODE', 13, t.muted, 700);
        text(p, y + hero * .71, fmt(s.total), Math.min(100, hero * .66, inner / (Math.max(1, fmt(s.total).length) * .59)), t.accent, 900);
        text(p, y + hero - 3, 'GITHUB CONTRIBUTIONS', 14, t.fg, 700);
        const top = y + hero + 10;
        if (tall) {
            const langH = available * .30;
            line(p, top, w - p, top);
            text(p, top + 23, 'TOP LANGUAGES', 13, t.muted, 700);
            const langs = s.languages.length ? s.languages : [{ name: 'No public language data', percent: 0 }];
            const lh = (langH - 34) / Math.max(5, langs.length);
            langs.forEach((l, i) => { const yy = top + 34 + (i + 1) * lh; line(p, yy + 5, w - p, yy + 5); text(p, yy - 3, String(i + 1).padStart(2, '0'), 14, t.second, 700); text(p + 38, yy - 3, trim(l.name, 24), Math.min(26, lh * .71), t.fg, 800); text(w - p, yy - 3, `${l.percent}%`, 16, t.accent, 700, 'end'); });
            const yy = top + langH + 10, rh = (bottom - yy - 10) / 2, ww = inner / 3 - 5;
            const v = [['Streak', `${s.longestStreak} days`], ['Stars', compact(s.stars)], ['Best month', s.bestMonth.name], ['Best day', s.bestDay.name], ['Active days', fmt(s.activeDays)], ['Power level', s.power]];
            v.forEach(([k, val], i) => stat(p + (i % 3) * (ww + 7.5), yy + Math.floor(i / 3) * (rh + 10), ww, rh, k, val, i % 2 ? t.second : t.fg));
        }
        else {
            const row = (bottom - top - 14) / 3;
            const v = [['Streak', `${s.longestStreak} days`], ['Stars', compact(s.stars)], ['Best month', s.bestMonth.name], ['Peak weekday', s.bestDay.name], ['Top language', s.languages[0]?.name ?? '—'], ['Power level', s.power]];
            v.forEach(([k, val], i) => { const x = p + (i % 2) * (inner / 2 + 4), yy = top + Math.floor(i / 2) * (row + 4); line(x, yy, x + inner / 2 - 8, yy); text(x, yy + Math.min(17, row * .29), k.toUpperCase(), 11, t.muted); text(x, yy + row - 9, trim(val, 19), Math.min(36, row * .48), i % 2 ? t.second : t.fg, 800); });
        }
    }
    else if (style === 'og') {
        const heatH = Math.min(100, available * .23);
        rect(p, y, inner, heatH, t.panel, 12);
        heat(p + 12, y + 10, inner - 24, heatH - 27);
        text(p + 12, y + heatH - 8, `${fmt(s.total)} contributions in ${s.year}`, 10, t.muted);
        const top = y + heatH + 8, row = (bottom - top - 24) / 4;
        const v = [['Active days', fmt(s.activeDays)], ['Longest streak', `${s.longestStreak} days`], ['Contributions', fmt(s.total)], ['Best month', s.bestMonth.name], ['Best day', s.bestDay.name], ['Repository stars', fmt(s.stars)], ['Top language', s.languages[0]?.name ?? '—'], ['Power level', s.power]];
        v.forEach(([k, val], i) => stat(p + (i % 2) * (inner / 2 + 4), top + Math.floor(i / 2) * (row + 5), inner / 2 - 4, row, k, val, [t.accent, t.second, t.third][i % 3]));
    }
    else {
        const hero = Math.min(available * .30, 220);
        rect(p, y, inner, hero, t.accent, 16);
        text(p + 17, y + 22, 'GITHUB CONTRIBUTIONS', 12, t.bg, 700);
        text(p + 17, y + hero - 16, fmt(s.total), Math.min(86, hero * .59, (inner - 34) / (Math.max(1, fmt(s.total).length) * .59)), t.bg, 900);
        const top = y + hero + 8;
        const rows = tall ? 4 : 3, row = (bottom - top - (rows - 1) * 8) / rows;
        const v = [['Streak', `${s.longestStreak} days`], ['Stars', compact(s.stars)], ['Best month', s.bestMonth.name], ['Best day', s.bestDay.name], ['Top language', s.languages[0]?.name ?? '—'], ['Power level', s.power]];
        v.forEach(([k, val], i) => stat(p + (i % 2) * (inner / 2 + 4), top + Math.floor(i / 2) * (row + 8), inner / 2 - 4, row, k, val, i % 2 ? t.second : t.fg));
        if (tall) {
            const yy = top + 3 * (row + 8);
            rect(p, yy, inner, row, t.panel, 12);
            text(p + 14, yy + 22, s.languageBasis === 'repositories' ? 'PRIMARY LANGUAGES BY REPOSITORY' : 'LANGUAGE MIX', 11, t.muted);
            let xx = p + 14;
            rect(xx, yy + 32, inner - 28, 10, t.muted, 2, 0.2);
            for (let i = 0; i < s.languages.length; i++) {
                const l = s.languages[i], ww = (inner - 28) * l.percent / 100;
                rect(xx, yy + 32, ww, 10, [t.accent, t.second, t.third, t.muted, '#777'][i], 2);
                xx += ww;
            }
            text(p + 14, yy + row - 12, trim(s.languages.map(l => `${l.name} ${l.percent}%`).join(' · '), 60), 12, t.fg);
        }
    }
    text(p, bottom + 12, 'GIT WRAPPED  /  ' + s.year, 10, t.muted, 700);
    text(w - p, bottom + 12, s.demo ? 'DEMO' : 'Through ' + s.asOf, 10, t.muted, 700, 'end');
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${escapeXml(s.profile.login)} ${s.year} Git Wrapped card"><title>${escapeXml(s.profile.login)} · ${s.year} Git Wrapped</title>${out.join('')}</svg>`;
}
