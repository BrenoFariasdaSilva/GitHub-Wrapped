import { test, expect } from '@playwright/test';
import { demoStats } from '../../shared/stats.mjs';
import { STYLES, SIZES } from '../../shared/card.mjs';
import { renderShowcase } from '../../scripts/showcase-images.mjs';
import { checkShowcase } from '../../scripts/check-showcase.mjs';
import { cpSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const red = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAAEklEQVR4nGP8z4AdMOEQH6QSAM1BAQ/oQeJvAAAAAElFTkSuQmCC';

for (const source of [red, '']) {
    test('isolated showcase renders ' + (source ? 'avatars' : 'initials'), async ({ page }, info) => {
        test.skip(info.project.name !== 'desktop', 'The renderer uses its own fixed viewports.');
        test.setTimeout(90000);
        const site = 'https://github-wrapped-e83.pages.dev';
        const accounts = ['BrenoFariasDaSilva', 'ManoelCampos'].map((login, i) => {
            const stats = demoStats(2026, i, new Date('2026-12-26T12:00:00Z'));
            return { ...stats, demo: false, profile: { ...stats.profile, login } };
        });
        const dir = info.outputPath('snapshot');
        cpSync('examples/2026/BrenoFariasdaSilva', dir, { recursive: true });
        const manifest = readdirSync(dir, { recursive: true }).map(f => f.replaceAll('\\', '/')).filter(f => f !== 'screenshots');
        const output = new Map();
        await renderShowcase({
            site, accounts, profile: site + '/profiles/BrenoFariasDaSilva?year=2026',
            story: site + '/story/2026/BrenoFariasDaSilva',
            compare: site + '/compare?a=BrenoFariasDaSilva&b=ManoelCampos&year=2026',
            cards: STYLES.map((style, i) => ({ style, size: SIZES[i], theme: 'festival' })),
            fetchAvatar: async () => source,
            save(name, bytes) {
                output.set(name, bytes);
                writeFileSync(join(dir, name), bytes);
            }
        });
        for (const style of STYLES) {
            const svg = output.get(style + '.svg');
            expect(svg.includes('href="data:image/png;base64,')).toBe(Boolean(source));
            const pixel = await page.evaluate(async encoded => {
                const img = new Image();
                img.src = 'data:image/png;base64,' + encoded;
                await img.decode();
                const ctx = document.createElement('canvas').getContext('2d')!;
                const pos = Math.round(img.width * 52 / 600);
                ctx.drawImage(img, -pos, -pos);
                return Array.from(ctx.getImageData(0, 0, 1, 1).data);
            }, output.get(style + '.png').toString('base64'));
            if (source) expect(pixel).toEqual([255, 0, 0, 255]);
            else expect(pixel).not.toEqual([255, 0, 0, 255]);
        }
        checkShowcase(dir, manifest);
    });
}
