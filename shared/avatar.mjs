// Embed only bounded raster images from GitHub; never put remote URLs in SVG.
export async function avatarData(profile, fetcher = fetch) {
    try {
        const url = new URL(profile.avatarUrl);
        if (url.protocol !== 'https:' || url.username || url.password || url.port || !['github.com', 'avatars.githubusercontent.com'].includes(url.hostname)) return '';
        const signal = AbortSignal.timeout(4000);
        let response = await fetcher(url.href, { redirect: 'manual', signal, credentials: 'omit' });
        if (response.status >= 300 && response.status < 400) {
            const location = response.headers.get('location');
            if (!location) return '';
            const next = new URL(location, url);
            if (next.origin !== 'https://avatars.githubusercontent.com' || next.username || next.password) return '';
            response = await fetcher(next.href, { redirect: 'error', signal, credentials: 'omit' });
        }
        const type = response.headers.get('content-type')?.split(';')[0];
        if (!response.ok || !['image/png', 'image/jpeg', 'image/webp'].includes(type) || !response.body) return '';
        const reader = response.body.getReader();
        const chunks = []; let length = 0;
        while (true) {
            const {done, value} = await reader.read();
            if (done) break;
            length += value.length;
            if (length > 512 * 1024) { await reader.cancel(); return ''; }
            chunks.push(value);
        }
        let binary = '';
        for (const chunk of chunks) for (const byte of chunk) binary += String.fromCharCode(byte);
        return `data:${type};base64,${btoa(binary)}`;
    } catch { return ''; }
}
