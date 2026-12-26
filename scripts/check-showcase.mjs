// The publisher uses only Node built-ins and the manifest from the reviewed commit.
import { execFileSync } from 'node:child_process';
import { lstatSync, readdirSync, readFileSync } from 'node:fs';
import { crc32 } from 'node:zlib';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = 'examples/2026/BrenoFariasdaSilva/';
const sensitive = /github_pat_|gh[pousr]_[\w]{25,}|AKIA[A-Z0-9]{16}|BEGIN [^\n]*PRIVATE KEY|(?:authorization|cookie|password|api[_-]?key|access[_-]?token|secret)\s*[:=]|https?:\/\/[^/\s]+@/i;

function requireValid(ok) {
    if (!ok) throw new Error('Invalid public showcase. Publication blocked.');
}

function checkFile(name, bytes, manifest) {
    if (name.endsWith('.png')) {
        requireValid(bytes.subarray(0, 8).toString('hex') === '89504e470d0a1a0a');
        // Browser screenshots need no text or other metadata chunks.
        let pos = 8;
        const chunks = [];
        while (pos + 12 <= bytes.length) {
            chunks.push(bytes.toString('latin1', pos + 4, pos + 8));
            const end = pos + 8 + bytes.readUInt32BE(pos);
            requireValid(end + 4 <= bytes.length && crc32(bytes.subarray(pos + 4, end)) === bytes.readUInt32BE(end));
            pos = end + 4;
        }
        requireValid(bytes.readUInt32BE(8) === 13 && bytes.readUInt32BE(16) > 0 && bytes.readUInt32BE(20) > 0);
        requireValid(pos === bytes.length && /^IHDR(IDAT)+IEND$/.test(chunks.join('')));
        return;
    }
    let text = new TextDecoder('utf8', { fatal: true }).decode(bytes);
    // Accept one exact card fragment. All remaining markup passes the original checks.
    if (['bento.svg', 'poster.svg', 'headline.svg', 'og.svg'].includes(name)) {
        const prefix = '<defs><clipPath id="avatar-clip"><circle cx="52" cy="52" r="20"/></clipPath></defs>' +
            '<image x="32" y="32" width="40" height="40" preserveAspectRatio="xMidYMid slice" ' +
            'clip-path="url(#avatar-clip)" href="data:image/png;base64,';
        const start = text.indexOf(prefix);
        if (start >= 0) {
            const end = text.indexOf('"/>', start + prefix.length);
            requireValid(end > start);
            const encoded = text.slice(start + prefix.length, end);
            const png = Buffer.from(encoded, 'base64');
            requireValid(png.length >= 45 && png.length <= 65536 && png.toString('base64') === encoded);
            requireValid(png.readUInt32BE(16) === 120 && png.readUInt32BE(20) === 120);
            checkFile('avatar.png', png, manifest);
            text = text.slice(0, start) + text.slice(end + 3);
        }
    }
    requireValid(!sensitive.test(text) && !/\0|\bon\w+\s*=|javascript:|data:|<!|<\?/i.test(text));
    if (name.endsWith('.csv')) {
        const [header, ...rows] = text.trimEnd().split(/\r?\n/);
        const compare = name === 'comparison.csv';
        requireValid(header === (compare ? 'date,BrenoFariasDaSilva,ManoelCampos' : 'date,contributions'));
        requireValid(rows.length > 0 && rows.length <= 365);
        for (const row of rows) requireValid((compare ? /^2026-\d\d-\d\d,\d+,\d+$/ : /^2026-\d\d-\d\d,\d+$/).test(row));
    } else if (name.endsWith('.svg')) {
        requireValid(text.startsWith('<svg ') && text.trimEnd().endsWith('</svg>'));
        requireValid(!/<(?!\/?(?:svg|rect|path|title|text)[\s/>])|href|url\s*\(|style\s*=/i.test(text));
    } else {
        requireValid(name.endsWith('.md') && text.startsWith('# ') && text.includes('BrenoFariasDaSilva'));
        requireValid(!/^\s*\[[^\n]+\]:/m.test(text));
        for (const [tag] of text.matchAll(/<[^>]*>/g)) {
            requireValid(/^<img src="[^"]+" alt="[^"]+" width="(?:420|600)">$/.test(tag) ||
                /^<a href="[^"]+">$/.test(tag) || tag === '</a>');
        }
        for (const [, link] of text.matchAll(/(?:\]\(|(?:src|href)=")([^)"\n]*)/g)) {
            requireValid(manifest.includes(link) || link === '../../../README.md' ||
                /^https:\/\/(github\.com|docs\.github\.com|github-wrapped-e83\.pages\.dev|raw\.githubusercontent\.com|img\.shields\.io)\/[^\s]+$/.test(link));
        }
        requireValid(!/<(?!\/?(?:a|img)[\s/>])|https?:\/\/(?!(?:github\.com|docs\.github\.com|github-wrapped-e83\.pages\.dev|raw\.githubusercontent\.com|img\.shields\.io)\/)/i.test(text));
    }
}

function trackedFiles() {
    return execFileSync('git', ['ls-tree', '-rz', '--name-only', 'HEAD', '--', root],
        { encoding: 'utf8' }).split('\0').filter(Boolean).map(path => path.slice(root.length));
}

export function checkShowcase(dir, manifest = trackedFiles()) {
    const expected = new Set(manifest);
    requireValid(expected.has('README.md') && expected.has('compare.md') && lstatSync(dir).isDirectory());
    function visit(prefix) {
        for (const base of readdirSync(join(dir, prefix))) {
            const name = prefix + base;
            const path = join(dir, name);
            const stat = lstatSync(path);
            if (name === 'screenshots' && stat.isDirectory()) {
                visit('screenshots/');
                continue;
            }
            requireValid(expected.delete(name) && stat.isFile() && stat.nlink === 1);
            requireValid(stat.size > 0 && stat.size <= (name.endsWith('.png') ? 4_000_000 : 250_000));
            checkFile(name, readFileSync(path), manifest);
        }
    }
    visit('');
    requireValid(expected.size === 0);
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
    checkShowcase(process.argv[2]);
}
