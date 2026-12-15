import site from '../data/site.json';
import towns from '../data/towns.json';
import { buy, sell, REVIEWED } from '../data/pathways.js';

export function GET({ site: origin }: { site: URL }) {
  const u = (p: string) => new URL(p, origin).href;
  const lines = [
    `# ${site.brand}`,
    '',
    `> ${site.tagline}. Plain-English, local help for buying and selling a home in ${towns.map((t) => t.name).join(', ')}, North Carolina: honest guides built from official North Carolina sources, free cost calculators, and home search. ${site.brand} is operated by a North Carolina real estate licensee${site.brokerage ? ` affiliated with ${site.brokerage}` : ''}. The guides are education, not legal, tax or financial advice.`,
    '',
    `Guides were last reviewed ${REVIEWED}. Each guide page lists the official sources it is based on (NC Real Estate Commission, CFPB, IRS, NC General Statutes).`,
    '',
    `## ${buy.title}`,
    ...buy.steps.map((s) => `- [${s.title}](${u(`${buy.base}${s.slug}/`)}): ${s.short}`),
    '',
    `## ${sell.title}`,
    ...sell.steps.map((s) => `- [${s.title}](${u(`${sell.base}${s.slug}/`)}): ${s.short}`),
    '',
    '## Tools',
    `- [Mortgage payment calculator](${u('/tools/mortgage-calculator/')}): monthly payment with property tax, insurance and HOA`,
    `- [Cash to close calculator](${u('/tools/cash-to-close/')}): the cash needed on closing day`,
    `- [Recent sales near you](${u('/tools/sold-comps/')}): closest sold homes and the price range they suggest`,
    `- [Seller net estimator](${u('/tools/seller-net/')}): what a seller keeps after payoff, commission and closing costs`,
    `- [Glossary](${u('/glossary/')}): plain-English real estate terms`,
    '',
    '## Agents',
    `- [Local agents](${u('/agents/')}): licensed Cary, Apex and Raleigh agents with brokerage and license number. Sponsored placements are labeled.`,
    '',
    '## Places',
    ...towns.map((t) => `- [${t.name}, NC](${u(`/${t.slug}/`)}): ${t.blurb}`),
    '',
    '## About',
    `- [How we work](${u('/how-we-work/')}): how the site is paid for and how agents are matched`,
    `- [Fair housing](${u('/fair-housing/')})`,
    '',
  ];
  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
