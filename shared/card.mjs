import { fmt, compact } from './stats.mjs';
export const THEMES = [
    { id: 'festival', name: 'Festival on ink', bg: '#161711', panel: '#26291e', fg: '#f5f4e8', muted: '#b2b49e', accent: '#dafa75', second: '#f59cb5', third: '#fbd371' },
    { id: 'green', name: 'Commit green', bg: '#092b21', panel: '#123e30', fg: '#e9f9e9', muted: '#a9cbb6', accent: '#9df09a', second: '#f0d675', third: '#70c9a1' },
    { id: 'lime', name: 'Ink × lime', bg: '#dafa75', panel: '#c5e95f', fg: '#151b10', muted: '#405026', accent: '#203a25', second: '#ff89ae', third: '#f8edb2' },
    { id: 'graphite', name: 'Graphite', bg: '#11131c', panel: '#222532', fg: '#f1f0fa', muted: '#a4a8bb', accent: '#b4a4ff', second: '#6ee2c2', third: '#eac17c' },
    { id: 'sunset', name: 'Sunset', bg: '#47233f', panel: '#633451', fg: '#fff3ea', muted: '#e3b5cf', accent: '#ffb06f', second: '#ff80b2', third: '#ffde9b' }
];
export const STYLES = ['bento', 'poster', 'headline', 'og'];
export const SIZES = [{ id: 'story', name: 'Story', ratio: '9:16', width: 1080, height: 1920 }, { id: 'square', name: 'Square', ratio: '1:1', width: 1080, height: 1080 }, { id: 'wide', name: 'Wide', ratio: '4:3', width: 1200, height: 900 }, { id: 'embed', name: 'Embed', ratio: '40:21', width: 1200, height: 630 }];
export const escapeXml = (v) => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));
const pick = (list, key, def) => list.find(x => x.id === key) ?? list[def];
const initials = (s) => (s.profile.name || s.profile.login).split(/[\s-]+/).map(w => w[0]).slice(0, 2).join('').toUpperCase() || 'G';
const trim = (s, n) => String(s).length > n ? String(s).slice(0, n - 1) + '…' : String(s);
