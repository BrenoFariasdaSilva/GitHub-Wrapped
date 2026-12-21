import { Component, inject, input, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { currentYear, validYear } from '../../../shared/stats.mjs';
@Component({ selector: 'gw-header', standalone: true, imports: [RouterLink], templateUrl: './header.html' })
export class HeaderComponent {
    private router = inject(Router);
    private route = inject(ActivatedRoute);
    year = input(currentYear());
    private readonly latest = currentYear();
    readonly years = Array.from({ length: this.latest - 2008 + 1 }, (_, i) => this.latest - i);
    readonly expanded = signal(false);
    readonly active = signal(currentYear());

    dismissOutside(event: FocusEvent | PointerEvent, picker: HTMLElement) {
        const target = event instanceof FocusEvent ? event.relatedTarget : event.target;
        if (this.expanded() && !picker.contains(target as Node | null)) this.expanded.set(false);
    }

    toggle(trigger: HTMLButtonElement, wheel: HTMLElement) {
        trigger.focus({ preventScroll: true });
        this.expanded.update(open => !open);
        if (this.expanded()) this.highlight(this.year(), wheel);
    }

    private highlight(year: number, wheel: HTMLElement) {
        const index = this.years.indexOf(year);
        if (index < 0) return;
        this.active.set(year);
        const row = wheel.children[index] as HTMLElement;
        wheel.scrollTo({ top: row.offsetTop - (wheel.clientHeight - row.offsetHeight) / 2,
            behavior: 'instant' });
    }

    // After a wheel or touch scroll, Enter should never choose an offscreen row.
    syncVisibleYear(wheel: HTMLElement) {
        if (!this.expanded()) return;
        const height = (wheel.children[0] as HTMLElement).offsetHeight;
        const top = this.years.indexOf(this.active()) * height;
        const bottom = wheel.scrollTop + wheel.clientHeight;
        if (top < wheel.scrollTop || top + height > bottom) {
            const center = Math.floor((wheel.scrollTop + wheel.clientHeight / 2) / height);
            this.active.set(this.years[center]);
        }
    }

    onKey(event: KeyboardEvent, trigger: HTMLButtonElement, wheel: HTMLElement) {
        const key = event.key;
        if (key === 'Tab' || key === 'Escape') {
            this.expanded.set(false);
            return;
        }
        if (!['ArrowDown', 'ArrowUp', 'Home', 'End', 'Enter', ' '].includes(key)) return;
        event.preventDefault();
        if (!this.expanded()) {
            this.toggle(trigger, wheel);
            if (key !== 'Home' && key !== 'End') return;
        }
        // Enter may arrive before scrollend, including during touch momentum.
        this.syncVisibleYear(wheel);
        switch (key) {
            case 'Home': this.highlight(this.years[0], wheel); break;
            case 'End': this.highlight(2008, wheel); break;
            case 'ArrowDown': this.highlight(this.active() - 1, wheel); break;
            case 'ArrowUp': this.highlight(this.active() + 1, wheel); break;
            default: this.selectYear(this.active());
        }
    }

    selectYear(year: number) {
        this.expanded.set(false);
        if (!validYear(year) || year === this.year()) return;
        if (this.route.snapshot.paramMap.has('year')) {
            void this.router.navigate(['/', year]);
            return;
        }
        // Keep the current form mounted and preserve profile or comparison parameters.
        void this.router.navigate([], {
            relativeTo: this.route, queryParams: { year }, queryParamsHandling: 'merge'
        });
    }
}
@Component({ selector: 'gw-footer', standalone: true, imports: [RouterLink], templateUrl: './header-1.html' })
export class FooterComponent {
    year = input(currentYear());
}
