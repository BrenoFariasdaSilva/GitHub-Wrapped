import { Component, inject, input } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { currentYear, validYear } from '../../../shared/stats.mjs';
@Component({ selector: 'gw-header', standalone: true, imports: [RouterLink], templateUrl: './header.html' })
export class HeaderComponent {
    private router = inject(Router);
    private route = inject(ActivatedRoute);
    year = input(currentYear());
    readonly years = Array.from({ length: currentYear() - 2008 + 1 }, (_, i) => 2008 + i);

    selectYear(value: string) {
        const year = Number(value);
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
