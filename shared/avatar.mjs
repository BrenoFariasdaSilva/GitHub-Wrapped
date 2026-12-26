const maxBytes = 512 * 1024;
const cdn = 'avatars.githubusercontent.com';

function allowed(url, initial) {
    return url.protocol === 'https:' && !url.username && !url.password && !url.port &&
        (url.hostname === cdn || (initial && url.hostname === 'github.com'));
}

function raster(type, bytes) {
    if (type === 'image/png') return bytes.startsWith('\x89PNG\r\n\x1a\n');
    if (type === 'image/jpeg') return bytes.startsWith('\xff\xd8\xff');
    return type === 'image/webp' && bytes.startsWith('RIFF') && bytes.slice(8, 12) === 'WEBP';
}

function unavailable(reason) {
    console.warn('GitHub avatar unavailable:', reason);
    return '';
}

// Embed only bounded raster images from GitHub; never put remote URLs in SVG.
export async function avatarData(profile, fetcher = fetch) {
    if (!profile.avatarUrl) return '';
    let stage = 'url';
    try {
        const url = new URL(profile.avatarUrl);
        if (!allowed(url, true)) return unavailable(stage);
        // Pages runtimes can reject redirect: 'error'. Inspect both responses
        // manually and accept only one hop, sharing a single timeout.
        const options = { redirect: 'manual', signal: AbortSignal.timeout(4000), credentials: 'omit' };
        stage = 'fetch';
        let response = await fetcher(url.href, options);
        if ([301, 302, 303, 307, 308].includes(response.status)) {
            stage = 'redirect';
            void response.body?.cancel().catch(() => {});
            const location = response.headers.get('location');
            if (!location) return unavailable(stage);
            const next = new URL(location, url);
            if (!allowed(next, false)) return unavailable(stage);
            stage = 'cdn-fetch';
            response = await fetcher(next.href, options);
        }
        const type = response.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
        if (response.status !== 200 || !response.body || !['image/png', 'image/jpeg', 'image/webp'].includes(type)) {
            void response.body?.cancel().catch(() => {});
            return unavailable(response.status === 200 ? 'content' : 'http-' + response.status);
        }
        stage = 'stream';
        const reader = response.body.getReader();
        let binary = '';
        while (true) {
            const {done, value} = await reader.read();
            if (done) break;
            if (binary.length + value.length > maxBytes) {
                void reader.cancel().catch(() => {});
                return unavailable('size');
            }
            for (let i = 0; i < value.length; i += 8192) {
                binary += String.fromCharCode(...value.subarray(i, i + 8192));
            }
        }
        if (!raster(type, binary)) return unavailable('signature');
        stage = 'encode';
        return `data:${type};base64,${btoa(binary)}`;
    } catch (error) {
        return unavailable(error?.name === 'TimeoutError' ? stage + '-timeout' : stage);
    }
}
