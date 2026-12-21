import { Component, inject, OnDestroy } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute } from '@angular/router';
import { map } from 'rxjs';
import { parseYear } from '../core/navigation';
import { FooterComponent, HeaderComponent } from '../shared/header';

@Component({
    selector: 'gw-privacy',
    standalone: true,
    imports: [HeaderComponent, FooterComponent],
    templateUrl: './privacy.html',
    styleUrl: './privacy.css'
})
export class PrivacyPage implements OnDestroy {
    private readonly title = inject(Title);
    private readonly previousTitle = this.title.getTitle();
    readonly year = toSignal(inject(ActivatedRoute).queryParamMap.pipe(
        map(params => parseYear(params.get('year')))
    ), { requireSync: true });

    constructor() {
        this.title.setTitle('Privacy Policy — GitHub Wrapped');
    }

    ngOnDestroy() {
        this.title.setTitle(this.previousTitle);
    }
}
