import * as mod from './api.mjs'; const api = mod.default || mod.api || Object.values(mod)[0]; export default { async fetch(request, env) { const pathname = new URL(request.url).pathname; if (pathname.startsWith('/api/')) return api(request, env, pathname); return env.ASSETS.fetch(request); } };

