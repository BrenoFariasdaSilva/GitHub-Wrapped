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
test('large contribution totals fit the Bento and Headline hero areas', () => { const huge = { ...s, total: Number.MAX_SAFE_INTEGER }; for (const style of ['bento', 'headline']) for (const size of ['story', 'square', 'wide']) { const svg = cardSvg(huge, style, 'festival', size); const label = Number.MAX_SAFE_INTEGER.toLocaleString('en-US'); const match = svg.match(new RegExp(`<text[^>]+font-size="([0-9.]+)"[^>]*>${label}</text>`)); assert.ok(match, `${style}/${size} total found`); assert.ok(Number(match[1]) < 50, `${style}/${size} total scales to fit`); } });
test('Unicode initials preserve complete emoji characters', () => { const named = { ...s, profile: { ...s.profile, name: '🚀 Ada' } }; const svg = cardSvg(named); assert.match(svg, /🚀A/); assert.doesNotMatch(svg, /[\uD800-\uDBFF](?![\uDC00-\uDFFF])/); });

test('embedded raster avatars are supported in every card layout', () => {
    const avatar = 'data:image/png;base64,aGVsbG8=';
    for (const style of STYLES) for (const size of SIZES) {
        assert.ok(cardSvg(s, style, 'graphite', size, avatar).includes(`href="${avatar}"`));
        assert.doesNotMatch(cardSvg(s, style, 'graphite', size, 'https://example.com/a.png'), /<image /);
    }
});
