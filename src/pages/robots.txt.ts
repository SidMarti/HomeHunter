import site from '../data/site.json';

// Built from site.json "indexable". Launch day = set indexable to true. No file edit needed.
export function GET({ site: origin }: { site: URL }) {
  const base = origin.href.replace(/\/$/, '');
  if (!site.indexable) {
    return new Response('# Site is not public yet.\nUser-agent: *\nDisallow: /\n', { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  }
  // Search and AI-answer crawlers we want to find us. Model-training crawlers are named separately
  // so you can change that choice in one place.
  const allow = ['Googlebot', 'Bingbot', 'OAI-SearchBot', 'ChatGPT-User', 'PerplexityBot', 'Perplexity-User', 'Claude-SearchBot', 'Claude-User', 'Applebot'];
  const training = ['GPTBot', 'ClaudeBot', 'Google-Extended', 'CCBot', 'Applebot-Extended'];
  const keepOut = ['/api/', '/account/', '/saved/', '/agent/', '/checkout/'];
  const rules = (agents: string[]) => agents.map((a) => `User-agent: ${a}`).join('\n') + '\n' + keepOut.map((p) => `Disallow: ${p}`).join('\n') + '\nAllow: /\n';
  const body = [
    '# Public pages are open to search engines and AI assistants that cite sources.',
    rules(['*']),
    '# AI search and answer crawlers (they link back to us)',
    rules(allow),
    '# AI model-training crawlers. Change "Allow" to "Disallow" below to opt out.',
    ...training.map((a) => `User-agent: ${a}\nAllow: /\n`),
    `Sitemap: ${base}/sitemap-index.xml`,
    `# AI-readable summary: ${base}/llms.txt`,
    '',
  ].join('\n');
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
