export default {
    async fetch(request, env) {
        const url = new URL(request.url);
        if (url.pathname.startsWith('/api/')) {
            url.hostname = 'standin-api.72-61-48-204.sslip.io';
            url.pathname = url.pathname.slice(4);
            return fetch(new Request(url, request));
        }
        return env.ASSETS.fetch(request);
    },
};
