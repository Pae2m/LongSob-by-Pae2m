import * as mod from './api.mjs';
const api = mod.default || mod.api || Object.values(mod)[0];

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) {
      return api(request, env, url.pathname);
    }
    const res = await env.ASSETS.fetch(request);
    if (res.status === 404 && /\.(jpg|jpeg|png|webp|gif)$/i.test(url.pathname)) {
      return fetch('https://my-pathology-study-lab-0775.foamystarfish3.chatgpt.site' + url.pathname);
    }
    return res;
  }
};

