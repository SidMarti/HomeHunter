// Static site is served by Workers Assets. Only /api/* runs this code.
import { handleLead } from './lead.js';
import { handleAuth, handleSaved } from './auth.js';
import { handleStats } from './stats.js';
import { handleChat } from './chat.js';

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === '/api/lead') {
      if (request.method !== 'POST') {
        return new Response('Method not allowed', { status: 405, headers: { Allow: 'POST' } });
      }
      return handleLead({ request, env, waitUntil: (p) => ctx.waitUntil(p) });
    }
    if (url.pathname.startsWith('/api/auth/')) return handleAuth({ request, env, path: url.pathname, waitUntil: (p) => ctx.waitUntil(p) });
    if (url.pathname === '/api/account/saved') return handleSaved({ request, env });
    if (url.pathname === '/api/chat') return handleChat({ request, env });
    if (url.pathname.startsWith('/api/listing-stats')) return handleStats({ request, env });
    return env.ASSETS.fetch(request);
  },
};
