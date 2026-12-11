import { Component, computed, input } from '@angular/core';
import type { Day, Count } from '../../../shared/stats.mjs';
@Component({ selector: 'gw-heatmap', standalone: true, templateUrl: './heatmap.html' })
export class HeatmapComponent {
    days = input.required<Day[]>();
    label = input('Contribution calendar');
    max = computed(() => Math.max(1, ...this.days().map(d => d.count)));
    description = computed(() => `${this.label()}: ${this.days().reduce((sum, day) => sum + day.count, 0)} contributions across ${this.days().length} days`);
    cells = computed(() => ([...Array<null>(this.days()[0]?.weekday ?? 0).fill(null), ...this.days()]));
    columns = computed(() => Math.max(1, Math.ceil(this.cells().length / 7)));
    level(n: number) { return Math.sqrt(n / this.max()); }
}
@Component({ selector: 'gw-bars', standalone: true, templateUrl: './heatmap-1.html' })
export class BarsComponent {
    items = input.required<Count[]>();
    peak = input('');
    max = computed(() => Math.max(1, ...this.items().map(x => x.count)));
    description = computed(() => this.items().map(x => x.name + ': ' + x.count).join(', '));
}
