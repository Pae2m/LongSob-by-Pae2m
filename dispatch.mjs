export default {
    async fetch(request, env) {
        const pathname = new URL(request.url).pathname;
        if (pathname.startsWith('/api/')) return api(request, env, pathname);
        if (request.method !== 'GET' && request.method !== 'HEAD') return new Response(null, {status: 405});
        const path = pathname === '/' ? '/index.html' : pathname;
        const asset = Object.hasOwn(assets, path) ? assets[path] : null;
        if (!asset) return new Response('Not found', {status: 404});
        const [type, data] = asset;
        const body = request.method === 'HEAD' ? null : Uint8Array.from(atob(data), char => char.charCodeAt(0));
        return new Response(body, {headers: {
            'Content-Type': type + (type.startsWith('text/') ? '; charset=utf-8' : ''),
            'Cache-Control': type === 'image/jpeg' ? 'public, max-age=86400' : 'no-cache',
            'X-Content-Type-Options': 'nosniff',
        }});
    },
};
