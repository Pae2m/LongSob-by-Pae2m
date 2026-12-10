import {api} from './api.mjs';

export default {
    fetch(request, env) {
        const {pathname} = new URL(request.url);
        if (pathname.startsWith('/api/')) return api(request, env, pathname);
        return env.ASSETS.fetch(request);
    },
};
