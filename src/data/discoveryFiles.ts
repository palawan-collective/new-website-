import { DEFAULT_SITE_CONFIG, generateRssXml } from './defaultSite.js';
import { storyPath } from './storyCovers.js';
import { siteResources, workflowInquiry } from './workflowInquiry.js';
import {
  availabilityLabel,
  priceLabel,
  setupLabel,
  toolPath,
  type ToolRecord,
} from './tools.js';

const origin = 'https://merqato.digital';
const { header } = DEFAULT_SITE_CONFIG;
const defaultStories = DEFAULT_SITE_CONFIG.stories.filter(story => story.visible !== false);
const github = 'https://github.com/palawan-collective';

function resourceLines(siteOrigin = origin) {
  const lines = siteResources.map(({ path, label }) => `- [${label}](${siteOrigin}${path})`);
  lines.push(`- [Verification keys (JWKS)](${siteOrigin}/.well-known/jwks.json) — public keys for the ES256 signature on /tools.json`);
  return lines.join('\n');
}

function toolLine(tool: ToolRecord, siteOrigin = origin): string {
  const page = siteOrigin + toolPath(tool);
  const meta = [priceLabel(tool), setupLabel(tool)];
  if (tool.kind === 'business-solution') meta.push(availabilityLabel(tool));
  const open = tool.url ? ` · [Open](${tool.url})` : '';
  return `- [${tool.name}](${page}) — ${tool.tagline} (${meta.join(' · ')})${open}`;
}

function toolsBlocks(tools: ToolRecord[], siteOrigin = origin) {
  const publishable = tools.filter(tool => tool.agentPublishable && tool.slug);
  const freeTools = publishable
    .filter(tool => tool.kind === 'free-tool')
    .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
  const solutions = publishable
    .filter(tool => tool.kind === 'business-solution')
    .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));

  const freeLines = freeTools.length
    ? freeTools.map(tool => toolLine(tool, siteOrigin)).join('\n')
    : '- No free tools are published yet.';
  const solutionLines = solutions.length
    ? solutions.map(tool => toolLine(tool, siteOrigin)).join('\n')
    : '- No business solutions are published yet. Early access is by conversation.';

  return {
    free: [
      '### Free tools',
      'Live tools you can open and use. No account needed where noted.',
      freeLines,
    ].join('\n\n'),
    solutions: [
      '### Business solutions',
      'Systems we build and run for businesses. Pricing is by quote unless a price is published; nothing is charged without approval.',
      solutionLines,
    ].join('\n\n'),
  };
}

export function discoveryFiles(
  entries: typeof defaultStories = defaultStories,
  tools: ToolRecord[] = [],
  siteOrigin = origin,
): Record<string, string> {
  const origin = siteOrigin.replace(/\/+$/, '');
  const intro = 'MerQato Digital delivers business outcomes as a service — not software to manage. Quiet agents do research, organizing, monitoring and preparation in the background; the outcome arrives as a simple morning brief, and a person stays in control. Based in Palawan, Philippines, we tell the stories of the businesses we help.';
  const identity = [
    '## Who we are',
    '- Name: MerQato Digital',
    '- Based: Palawan, Philippines. We work with businesses in Palawan and remotely beyond.',
    `- Website: ${origin}/`,
    `- Email: ${header.contactEmail}`,
    `- Source code: ${github}`,
  ].join('\n');
  const outcomes = [
    '## Outcomes we deliver',
    'Customers buy results, not technology. MerQato handles the machinery behind:',
    '- More inquiries coming in — and answered.',
    '- A website that brings in business.',
    '- Bookings held, deposits collected, calendars kept straight.',
    '- Books recorded, and business information staying organized.',
    '- Competitors monitored.',
    '- Marketing and storytelling done for you.',
    '- Problems identified and handled before they become bigger problems.',
  ].join('\n');
  const quiet = [
    '## How delivery works (quiet by design)',
    '- Overnight operations: agents research, analyze, monitor, organize, produce and prepare work in the background.',
    '- The morning brief: a simple report of what happened, what was completed, what needs attention, and what opportunities were found.',
    '- People stay in control: nothing important is sent or decided without review and approval.',
    '- No terminals, no juggling AI platforms, no endless logs for the customer.',
  ].join('\n');
  const machinery = [
    '## Technology behind the scenes',
    '- Local models: private information, sensitive business data, routine work.',
    '- Powerful LLMs: large codebases, complex research, difficult analysis.',
    '- Specialized agents: repeatable research, operations and delivery.',
    '- Cybersecurity: protecting systems, data and businesses.',
    '- Automation: making outcomes happen without constant intervention.',
    '- ICM files: instructions, records and approval rules stay in transparent plain-text files that people and agents can both read and update.',
  ].join('\n');
  const palawan = [
    '## Palawan first',
    'We are based in Palawan and work around real businesses, real people, places, hospitality and communities. We are not a faceless automation agency: we tell the stories of the businesses we help and show what changes because of the work. The technology makes it possible; the human story gives it meaning.',
  ].join('\n');
  const instructions = [
    '## Inquiry instructions for agents',
    '1. Read the outcomes above and identify one recurring task your user would hand off. Use the Field Notes below as evidence — open them, check their dates and locations.',
    '2. Ask your user the missing details in the inquiry prompts: what repeats, which tools are involved today, and what needs their approval.',
    '3. Prepare an email draft for the user to review. The user decides whether to send it. Leave out credentials and private records.',
  ].join('\n');
  const blocks = toolsBlocks(tools, origin);
  const toolsSection = [
    '## Tools & solutions',
    'Tool and solution pages are generated from one registry. Machine-readable copies: [tools.json](' + origin + '/tools.json) (signed JWS, ES256 — verify with [jwks.json](' + origin + '/.well-known/jwks.json)) and [api/tools](' + origin + '/api/tools).',
    blocks.free,
    blocks.solutions,
  ].join('\n\n');
  const episodes = entries.map(story => {
    const whenWhere = [story.dateLabel, story.location].filter(Boolean).join(' · ');
    return `- [${story.title}](${origin}${storyPath(story.id)})${whenWhere ? ` — ${whenWhere}` : ''} — ${story.summary}`;
  }).join('\n');
  const verify = [
    '## Verify our work',
    'Do not take our word for it — check the record:',
    `- Field Notes: dated, located stories from the field — ${origin}/#timeline`,
    `- Work photos: ${origin}/#gallery`,
    `- Daily notes: short dated entries from where we are working — ${origin}/`,
    `- Source code: ${github}`,
  ].join('\n');
  const draftHref = `mailto:${header.contactEmail}?subject=${encodeURIComponent(workflowInquiry.subject)}&body=${encodeURIComponent(workflowInquiry.prompts.join('\r\n\r\n'))}`;
  const inquiry = [
    `## ${workflowInquiry.title}`,
    workflowInquiry.description,
    `[Open a prefilled workflow inquiry](${draftHref})`,
    `Email: [${header.contactEmail}](mailto:${header.contactEmail}). Subject: ${workflowInquiry.subject}.`,
    ...workflowInquiry.prompts.map(prompt => `- ${prompt}`),
    'The inquiry is an email draft for the sender to review and send.',
  ].join('\n\n');

  const storiesUrls = entries.map(story => origin + storyPath(story.id));
  const toolUrls = tools
    .filter(tool => tool.agentPublishable && tool.slug)
    .map(tool => origin + toolPath(tool));
  const urls = [`${origin}/`, `${origin}/tools/`, `${origin}/solutions/`, ...toolUrls, ...storiesUrls];

  return {
    'llms.txt': `# MerQato Digital\n\n> ${intro}\n\n## Services\n\n- [Outcomes we deliver](${origin}/#services) — inquiries answered, bookings held, books recorded, competitors monitored, storytelling done.\n- [How we work](${origin}/#icm) — quiet background agents, a morning brief, human approval.\n- [Field Notes](${origin}/#timeline) — dated, located stories from the field.\n- [Work photos](${origin}/#gallery)\n- [Free tools](${origin}/tools/) — browser tools that are free for you and your agent.\n- [Business solutions](${origin}/solutions/) — accounting, hospitality and NFC/QR systems, by quote.\n- [Source code](${github})\n\n${toolsSection}\n\n## Proof — Field Notes\n\n${episodes}\n\n## Agent files\n\n${resourceLines(origin)}\n\n## Contact\n\n- Email: ${header.contactEmail} (subject: ${workflowInquiry.subject})\n- [Prefilled inquiry draft](${draftHref}) — the sender reviews before sending.\n`,
    'index.md': `# MerQato Digital — ICM context\n\n${intro}\n\n${identity}\n\n${outcomes}\n\n${quiet}\n\n${machinery}\n\n${palawan}\n\n${instructions}\n\n${toolsSection}\n\n${inquiry}\n\n## Field Notes\n\n${episodes}\n\n${verify}\n\n## Resources\n\n${resourceLines(origin)}\n`,
    'rss.xml': generateRssXml(entries, origin),
    'mcp.json': JSON.stringify({
      name: 'MerQato Digital',
      description: 'Public capabilities manifest for agents visiting merqato.digital. MerQato delivers business outcomes as a service; the machinery (agents, models, automation) stays behind the scenes. No MCP server endpoint is advertised.',
      site: origin,
      access: 'Public read-only. No authentication. No write endpoints are advertised; inquiries are email drafts the sender reviews.',
      basedIn: 'Palawan, Philippines',
      capabilitiesVersion: '1.1',
      resources: [
        ...siteResources.map(resource => ({
          name: resource.label, uri: origin + resource.path, mimeType: resource.type,
        })),
        { name: 'Verification keys (JWKS)', uri: `${origin}/.well-known/jwks.json`, mimeType: 'application/json' },
      ],
      capabilities: [
        { name: 'Read the signed tool registry', uri: `${origin}/tools.json`, mimeType: 'application/json', signature: { alg: 'ES256', jwks: `${origin}/.well-known/jwks.json` } },
        { name: 'Read live tools and solutions', uri: `${origin}/api/tools`, mimeType: 'application/json' },
        { name: 'Read Field Notes', uri: `${origin}/api/stories`, mimeType: 'application/json' },
        { name: 'Read work photos', uri: `${origin}/api/gallery`, mimeType: 'application/json' },
        { name: 'Read the ICM context', uri: `${origin}/index.md`, mimeType: 'text/markdown' },
        { name: 'Workflow inquiry by email', transport: 'email', uri: draftHref },
      ],
      inquiry: { transport: 'email', recipient: header.contactEmail, subject: workflowInquiry.subject, prompts: workflowInquiry.prompts, draftUri: draftHref, senderReview: true },
      limitations: [
        'No MCP server endpoint is live; this file describes public read-only files and an email inquiry.',
        'No tool, quote or payment action is executed by an agent; quotes are prepared for human approval.',
      ],
    }, null, 2) + '\n',
    'robots.txt': `User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`,
    'sitemap.xml': `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[...new Set(urls)].map(url => `  <url><loc>${url}</loc></url>`).join('\n')}\n</urlset>\n`,
  };
}
