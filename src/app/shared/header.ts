import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { currentYear } from '../../../shared/stats.mjs';
@Component({ selector: 'gw-header', standalone: true, imports: [RouterLink], templateUrl: './header.html' })
export class HeaderComponent {
    year = input(currentYear());
}
@Component({ selector: 'gw-footer', standalone: true, imports: [RouterLink], templateUrl: './header-1.html' })
export class FooterComponent {
    year = input(currentYear());
}
