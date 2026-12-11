import { Component, computed, input, signal } from '@angular/core';
import { cardSvg, SIZES, STYLES, THEMES } from '../../../shared/card.mjs';
import type { Stats } from '../../../shared/stats.mjs';

@Component({ selector: 'gw-cards', standalone: true, templateUrl: './cards.html' })
export class CardsComponent {
    stats = input.required<Stats>();
    theme = signal('festival');
    size = signal('story');
    themes = THEMES;
    sizes = SIZES.filter(option => option.id !== 'embed');
    dimensions = computed(() => SIZES.find(option => option.id === this.size()) ?? SIZES[0]);
    themeName = computed(() => THEMES.find(option => option.id === this.theme())?.name ?? '');
    cards = computed(() => STYLES.map(style => ({ style, url: this.dataUrl(cardSvg(this.stats(), style, this.theme(), this.size())) })));
    private dataUrl(svg: string) { return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); }
}
