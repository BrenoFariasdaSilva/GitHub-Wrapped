import { Component, computed, input, signal } from '@angular/core';
import { cardSvg, SIZES, STYLES, THEMES } from '../../../shared/card.mjs';
import type { Stats } from '../../../shared/stats.mjs';

@Component({ selector: 'gw-cards', standalone: true, templateUrl: './cards.html' })
export class CardsComponent {
    stats = input.required<Stats>();
    theme = signal('festival');
    size = signal('story');
    busy = signal('');
    status = signal('');
    themes = THEMES;
    sizes = SIZES.filter(option => option.id !== 'embed');
    dimensions = computed(() => SIZES.find(option => option.id === this.size()) ?? SIZES[0]);
    themeName = computed(() => THEMES.find(option => option.id === this.theme())?.name ?? '');
    cards = computed(() => STYLES.map(style => ({ style, url: this.dataUrl(cardSvg(this.stats(), style, this.theme(), this.size())) })));
    private dataUrl(svg: string) { return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); }
    async download(style: string, override?: string) {
        if (this.busy()) return;
        this.busy.set(style);
        this.status.set('');
        let svgUrl = '', pngUrl = '';
        try {
            const size = override ?? this.size(), dimensions = SIZES.find(option => option.id === size) ?? SIZES[0];
            const svg = cardSvg(this.stats(), style, this.theme(), size);
            svgUrl = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }));
            const image = new Image();
            image.src = svgUrl;
            await image.decode();
            const canvas = document.createElement('canvas');
            canvas.width = dimensions.width;
            canvas.height = dimensions.height;
            const context = canvas.getContext('2d');
            if (!context) throw new Error('Canvas unavailable');
            context.drawImage(image, 0, 0, dimensions.width, dimensions.height);
            const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(value => value ? resolve(value) : reject(new Error('PNG export failed')), 'image/png'));
            pngUrl = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = pngUrl;
            link.download = `git-wrapped-${this.stats().profile.login}-${this.stats().year}-${style}-${this.theme()}-${size}.png`;
            link.click();
            this.status.set('PNG downloaded.');
        } catch {
            this.status.set('Could not export the card. Try another browser or size.');
        } finally {
            if (svgUrl) URL.revokeObjectURL(svgUrl);
            if (pngUrl) setTimeout(() => URL.revokeObjectURL(pngUrl), 1000);
            this.busy.set('');
        }
    }
}
