import { Component, DestroyRef, inject, computed, input, signal, effect } from '@angular/core';
import { cardSvg, SIZES, STYLES, THEMES } from '../../../shared/card.mjs';
import type { Stats } from '../../../shared/stats.mjs';
import { profileUrl } from '../core/navigation';

@Component({ selector: 'gw-cards', standalone: true, templateUrl: './cards.html' })
export class CardsComponent {
    stats = input.required<Stats>();
    private destroy = inject(DestroyRef);
    private generation = computed(() => {
        const stats = this.stats();
        const ready = stats.demo ? Promise.resolve('') : this.loadAvatar(stats.profile.login);
        return { stats, ready, avatar: signal('') };
    });
    starPrompt = signal(false);
    constructor() {
        effect(() => {
            const generation = this.generation();
            void generation.ready.then(value => generation.avatar.set(value));
        });
        effect(onCleanup => {
            const stats = this.stats();
            this.starPrompt.set(false);
            if (stats.demo) return;
            try { if (sessionStorage.getItem('gw-star-prompt')) return; } catch {}
            const timer = setTimeout(() => {
                this.starPrompt.set(true);
                try { sessionStorage.setItem('gw-star-prompt', '1'); } catch {}
            }, 5000);
            onCleanup(() => clearTimeout(timer));
        });
    }
    theme = signal('festival');
    size = signal('story');
    busy = signal('');
    status = signal('');
    embedKind = signal('README (Markdown)');
    embedKinds = ['README (Markdown)', 'HTML', 'Image URL'];
    themes = THEMES;
    sizes = SIZES.filter(option => option.id !== 'embed');
    dimensions = computed(() => SIZES.find(option => option.id === this.size()) ?? SIZES[0]);
    themeName = computed(() => THEMES.find(option => option.id === this.theme())?.name ?? '');
    cards = computed(() => STYLES.map(style => ({ style, url: this.dataUrl(cardSvg(this.stats(), style, this.theme(), this.size(), this.generation().avatar())) })));
    embedPreview = computed(() => this.dataUrl(cardSvg(this.stats(), 'bento', this.theme(), 'embed', this.generation().avatar())));
    private async loadAvatar(login: string): Promise<string> {
        let stage = 'fetch';
        try {
            const response = await fetch('/api/avatar?username=' + encodeURIComponent(login), { signal: AbortSignal.timeout(7000) });
            if (!response.ok) {
                console.warn('Avatar request failed:', response.status);
                return '';
            }
            stage = 'json';
            const { avatar } = await response.json();
            return typeof avatar === 'string' && avatar.length <= 700000 && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(avatar) ? avatar : '';
        } catch {
            console.warn('Avatar request failed:', stage);
            return '';
        }
    }
    private dataUrl(svg: string) { return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); }
    shareUrl() { return location.origin + profileUrl(this.stats().profile.login, this.stats().year); }
    embedUrl() {
        const query = new URLSearchParams({ username: this.stats().profile.login, year: String(this.stats().year), theme: this.theme(), size: 'embed', style: 'bento' });
        return location.origin + '/api/card?' + query;
    }
    embedCode = computed(() => {
        const kind = this.embedKind(), url = this.embedUrl(), profile = this.shareUrl();
        const alt = `@${this.stats().profile.login}'s Git Wrapped ${this.stats().year}`;
        return kind === 'HTML' ? `<a href="${profile.replace(/&/g, '&amp;')}"><img src="${url.replace(/&/g, '&amp;')}" alt="${alt}" /></a>` : kind === 'Image URL' ? url : `[![${alt}](${url})](${profile})`;
    });
    async copy(value: string) {
        try {
            if (!navigator.clipboard) throw new Error();
            await navigator.clipboard.writeText(value);
            this.status.set('Copied to clipboard.');
        } catch {
            this.status.set('Clipboard unavailable. Select and copy the link manually.');
        }
    }
    async share() {
        try {
            if (navigator.share) await navigator.share({ title: `My ${this.stats().year} in code`, url: this.shareUrl() });
            else await this.copy(this.shareUrl());
        } catch (error) {
            if (!(error instanceof DOMException && error.name === 'AbortError')) this.status.set('Sharing unavailable. Copy the profile link instead.');
        }
    }
    async download(style: string, override?: string) {
        if (this.busy()) return;
        this.busy.set(style);
        this.status.set('');
        let svgUrl = '', pngUrl = '';
        try {
            const size = override ?? this.size(), dimensions = SIZES.find(option => option.id === size) ?? SIZES[0];
            const generation = this.generation(), theme = this.theme();
            const { stats, ready } = generation;
            const avatar = await ready;
            if (this.destroy.destroyed || generation !== this.generation()) return;
            const svg = cardSvg(stats, style, theme, size, avatar);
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
            if (this.destroy.destroyed || generation !== this.generation()) return;
            pngUrl = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = pngUrl;
            link.download = `git-wrapped-${stats.profile.login}-${stats.year}-${style}-${theme}-${size}.png`;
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
