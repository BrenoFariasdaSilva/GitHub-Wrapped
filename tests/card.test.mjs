import test from 'node:test';
import assert from 'node:assert/strict';
import { cardSvg, escapeXml, STYLES, THEMES, SIZES } from '../shared/card.mjs';
import { demoStats } from '../shared/stats.mjs';
const s = demoStats(2025, 0, new Date('2026-12-04'));
for (const style of STYLES) {
    test(`${style}: all five themes and four sizes produce valid-size SVG`, () => { for (const theme of THEMES)
        for (const size of SIZES) {
            const svg = cardSvg(s, style, theme.id, size.id);
            assert.match(svg, new RegExp(`width="${size.width}" height="${size.height}"`));
            assert.match(svg, /^<svg /);
            assert.match(svg, /<\/svg>$/);
            assert.match(svg, /DEMO DATA/);
            assert.doesNotMatch(svg, /NaN|Infinity|undefined/);
        } });
}
test('all 4 story layout outputs differ', () => { assert.equal(new Set(STYLES.map(style => cardSvg(s, style))).size, 4); });
test('untrusted display data is escaped; SVG has no scripts or external resources', () => { const data = { ...s, profile: { ...s.profile, login: '<script>alert(1)</script>', name: '< & >' } }; const svg = cardSvg(data); assert.doesNotMatch(svg, /<script|<image |onload=|<foreignObject/i); assert.match(svg, /&lt;script&gt;/); assert.equal(escapeXml(`<&>"'`), '&lt;&amp;&gt;&quot;&apos;'); });
test('zero-data card contains finite geometry', () => { const blank = { ...s, total: 0, longestStreak: 0, days: [], languages: [], bestMonth: { name: '—', count: 0 }, bestDay: { name: '—', count: 0 } }; for (const style of STYLES)
    assert.doesNotMatch(cardSvg(blank, style, 'graphite', 'square'), /NaN|Infinity|undefined/); });
