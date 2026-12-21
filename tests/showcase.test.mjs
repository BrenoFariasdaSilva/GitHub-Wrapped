import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { STYLES, SIZES } from '../shared/card.mjs';

const dir = new URL('../examples/2026/BrenoFariasdaSilva/', import.meta.url);
const read = file => readFileSync(new URL(file, dir), 'utf8');
const index = read('README.md');
const comparison = read('compare.md');
const files = readdirSync(dir, { recursive: true }).map(path => path.replaceAll('\\', '/'));

test('the 2026 index covers every page and all local assets resolve', () => {
    const date = index.match(/as of \*\*(20\d\d-\d\d-\d\d) UTC/)[1];
    const referenced = new Set();
    for (const file of files.filter(f => f.endsWith('.md'))) {
        const text = read(file);
        if (file !== 'README.md') {
            assert.ok(index.includes('](' + file + ')'), file);
            assert.ok(text.includes('[2026 index](README.md)'), file);
            assert.ok(text.includes('as of ' + date + ' UTC'), file);
        }
        for (const [, target] of text.matchAll(/(?:\]\(|src=")([^)"\n]+)/g)) {
            if (target.startsWith('https://')) continue;
            assert.ok(statSync(new URL(target, dir)).isFile(), target);
            referenced.add(target);
        }
    }
    for (const file of files.filter(f => /\.(svg|png|csv)$/.test(f))) assert.ok(referenced.has(file), file);
    assert.ok(comparison.includes('https://github-wrapped-e83.pages.dev/compare?a=BrenoFariasDaSilva&b=ManoelCampos&year=2026'));
});

test('public daily series reproduce both comparison columns and the calendar', () => {
    const [header, ...lines] = read('comparison.csv').trim().split(/\r?\n/);
    assert.equal(header, 'date,BrenoFariasDaSilva,ManoelCampos');
    const rows = lines.map(line => line.split(','));
    assert.deepEqual(read('days.csv').trim().split(/\r?\n/).slice(1), rows.map(([date, a]) => date + ',' + a));
    assert.ok(rows.length > 0 && rows.length <= 365);
    const calendar = read('calendar.svg');
    for (const [i, [date, a, b]] of rows.entries()) {
        assert.equal(date, new Date(Date.UTC(2026, 0, i + 1)).toISOString().slice(0, 10));
        assert.match(a, /^\d+$/);
        assert.match(b, /^\d+$/);
        assert.ok(calendar.includes('<title>' + date + ' · ' + a + '</title>'));
    }
    assert.ok(index.includes('Calendar through ' + rows.at(-1)[0]));
    for (const col of [1, 2]) {
        const days = rows.map(row => Number(row[col]));
        let longest = 0, run = 0;
        for (const n of days) {
            run = n ? run + 1 : 0;
            longest = Math.max(longest, run);
        }
        for (const [label, expected] of [
            ['Calendar contributions', days.reduce((a, b) => a + b, 0)],
            ['Longest streak in days', longest], ['Active days', days.filter(Boolean).length]
        ]) {
            const line = comparison.split('\n').find(l => l.startsWith('| ' + label + ' |'));
            assert.equal(line.split('|')[col + 1].trim(), expected.toLocaleString('en-US'));
        }
    }
});

test('every card has matching dated SVG and PNG sizes and an embed example', () => {
    for (const [i, style] of STYLES.entries()) {
        const png = readFileSync(new URL(style + '.png', dir));
        const { width, height } = SIZES[i];
        assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
        assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [width, height]);
        const svg = read(style + '.svg');
        assert.ok(svg.includes(`width="${width}" height="${height}"`));
        assert.ok(svg.includes('BrenoFariasDaSilva 2026'));
        assert.ok(svg.includes(index.match(/Calendar through ([\d-]+)/)[1]));
        assert.ok(read(style + '.md').includes('year=2026&style=' + style));
    }
});
