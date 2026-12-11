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
