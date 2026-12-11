import { AfterViewInit, Component, ElementRef, OnDestroy, ViewChild, input, effect } from '@angular/core';
import type { CountRow } from '../core/api';
type Geo = number[][][];
@Component({ selector: 'gw-globe', standalone: true, templateUrl: './globe.html' })
export class GlobeComponent implements AfterViewInit, OnDestroy {
    @ViewChild('canvas')
    canvas!: ElementRef<HTMLCanvasElement>;
    countries = input<CountRow[]>([]);
    private geo: Geo = [];
    private places: Record<string, number[]> = {};
    private lon = -20;
    private lat = 12;
    private zoom = 1;
    private drag: {
        x: number;
        y: number;
        id: number;
    } | null = null;
    private observer?: ResizeObserver;
    private alive = true;
    private ready = false;
    private raf = 0;
    private last = 0;
    private reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    constructor() { effect(() => { this.countries(); if (this.ready)
        this.draw(); }); }
    ngAfterViewInit() { this.ready = true; this.observer = new ResizeObserver(() => this.draw()); this.observer.observe(this.canvas.nativeElement); void Promise.all([fetch('/world.json').then(r => r.json()), fetch('/places.json').then(r => r.json())]).then(([g, p]) => { if (this.alive) {
        this.geo = g;
        this.places = p;
        this.draw();
    } }).catch(() => this.draw()); if (!this.reduced)
        this.raf = requestAnimationFrame(this.tick); }
    ngOnDestroy() { this.alive = false; cancelAnimationFrame(this.raf); this.observer?.disconnect(); }
    private tick = (now: number) => { if (!this.drag && this.last && now - this.last > 40) {
        this.lon = (this.lon + .12) % 360;
        this.draw();
        this.last = now;
    }
    else if (!this.last)
        this.last = now; this.raf = requestAnimationFrame(this.tick); };
    down(e: PointerEvent) { this.drag = { x: e.clientX, y: e.clientY, id: e.pointerId }; this.canvas.nativeElement.setPointerCapture(e.pointerId); }
    move(e: PointerEvent) { if (!this.drag || e.pointerId !== this.drag.id)
        return; this.lon -= (e.clientX - this.drag.x) * .45; this.lat = Math.max(-80, Math.min(80, this.lat + (e.clientY - this.drag.y) * .45)); this.drag = { x: e.clientX, y: e.clientY, id: e.pointerId }; this.draw(); }
    up(e: PointerEvent) { if (this.drag?.id === e.pointerId)
        this.drag = null; }
    wheel(e: WheelEvent) { if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        this.zoom = Math.max(.8, Math.min(1.6, this.zoom - e.deltaY * .002));
        this.draw();
    } }
    key(e: KeyboardEvent) { switch (e.key) {
        case 'ArrowLeft':
            this.lon -= 10;
            break;
        case 'ArrowRight':
            this.lon += 10;
            break;
        case 'ArrowUp':
            this.lat = Math.min(80, this.lat + 10);
            break;
        case 'ArrowDown':
            this.lat = Math.max(-80, this.lat - 10);
            break;
        case '+':
        case '=':
            this.zoom = Math.min(1.6, this.zoom + .1);
            break;
        case '-':
            this.zoom = Math.max(.8, this.zoom - .1);
            break;
        default: return;
    } e.preventDefault(); this.draw(); }
    private draw() {
        const el = this.canvas.nativeElement, ctx = el.getContext('2d');
        if (!ctx)
            return;
        const w = el.clientWidth, h = el.clientHeight;
        if (!w || !h)
            return;
        const dpr = Math.min(devicePixelRatio || 1, 2);
        if (el.width !== Math.round(w * dpr) || el.height !== Math.round(h * dpr)) {
            el.width = Math.round(w * dpr);
            el.height = Math.round(h * dpr);
        }
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);
        const cx = w / 2, cy = h / 2, r = Math.min(w, h) * .43 * this.zoom, rad = Math.PI / 180, lat0 = this.lat * rad;
        const project = (lng: number, lat: number) => { const a = (lng - this.lon) * rad, b = lat * rad; return [cx + r * Math.cos(b) * Math.sin(a), cy - r * (Math.cos(lat0) * Math.sin(b) - Math.sin(lat0) * Math.cos(b) * Math.cos(a)), Math.sin(lat0) * Math.sin(b) + Math.cos(lat0) * Math.cos(b) * Math.cos(a)]; };
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, 2 * Math.PI);
        const grad = ctx.createRadialGradient(cx - r * .3, cy - r * .3, 0, cx, cy, r);
        grad.addColorStop(0, '#24382b');
        grad.addColorStop(1, '#0e1712');
        ctx.fillStyle = grad;
        ctx.fill();
        ctx.strokeStyle = '#516347';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.clip();
        const trace = (points: number[][], color: string) => { ctx.beginPath(); let prev = false; for (const [lng, lat] of points) {
            const [x, y, z] = project(lng, lat);
            if (z >= 0) {
                if (prev)
                    ctx.lineTo(x, y);
                else
                    ctx.moveTo(x, y);
                prev = true;
            }
            else
                prev = false;
        } ctx.strokeStyle = color; ctx.lineWidth = .8; ctx.stroke(); };
        for (let a = -75; a <= 75; a += 15)
            trace(Array.from({ length: 73 }, (_, i) => [-180 + i * 5, a]), '#34493b');
        for (let a = -180; a < 180; a += 15)
            trace(Array.from({ length: 37 }, (_, i) => [a, -90 + i * 5]), '#34493b');
        for (const poly of this.geo)
            trace(poly, '#78946b');
        for (const c of this.countries()) {
            const place = this.places[c.name];
            if (!place)
                continue;
            const [x, y, z] = project(place[0], place[1]);
            if (z < 0)
                continue;
            const rr = Math.min(12, 3 + Math.sqrt(c.count));
            ctx.beginPath();
            ctx.arc(x, y, rr * 2, 0, 2 * Math.PI);
            ctx.fillStyle = '#dafa7529';
            ctx.fill();
            ctx.beginPath();
            ctx.arc(x, y, rr, 0, 2 * Math.PI);
            ctx.fillStyle = '#dafa75';
            ctx.fill();
        }
        ctx.restore();
    }
}
