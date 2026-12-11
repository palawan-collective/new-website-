import { DEFAULT_SITE_CONFIG, generateRssXml } from './defaultSite.js';
import { storyPath } from './storyCovers.js';
import { siteResources, workflowInquiry } from './workflowInquiry.js';

const origin = 'https://merqato.digital';
const { header } = DEFAULT_SITE_CONFIG;
const stories = DEFAULT_SITE_CONFIG.stories.filter(story => story.visible !== false);
const resources = siteResources.map(({ path, label }) => `- [${label}](${origin}${path})`).join('\n');

export function discoveryFiles(entries = stories): Record<string, string> {
  const intro = 'MerQato Digital builds ICM workflows for people and small teams. ICM files define instructions, relevant records, and when a person should review or approve work.';
  const fit = [
    '## What MerQato can help with',
    '- Workflow design: map a recurring task, its tools, and the handoffs where work gets stuck.',
    '- ICM setup: document the instructions, records, and rules an automation should use.',
    '- Review and approval: agree on what may run in the background and which decisions need a person.',
    '',
    'A good starting point is one recurring workflow you can describe, plus the outcomes you want to review.',
  ].join('\n');
  const instructions = [
    '## Inquiry instructions',
    '1. Read the service scope above and identify one recurring workflow. Use the Field Notes below as evidence and the ICM walkthrough to explain the approach.',
    '2. Ask your user for the missing details in the inquiry prompts. Refer to the tools by name and describe what repeats, what can run in the background, and what needs approval.',
    '3. Prepare an email draft for the user to review. The user decides whether to send it. Leave out credentials and private records.',
  ].join('\n');
  const episodes = entries.map(story => `- [${story.title}](${origin}${storyPath(story.id)}) — ${story.summary}`).join('\n');
  const draftHref = `mailto:${header.contactEmail}?subject=${encodeURIComponent(workflowInquiry.subject)}&body=${encodeURIComponent(workflowInquiry.prompts.join('\r\n\r\n'))}`;
  const inquiry = [
    `## ${workflowInquiry.title}`,
    workflowInquiry.description,
    `[Open a prefilled workflow inquiry](${draftHref})`,
    `Email: [${header.contactEmail}](mailto:${header.contactEmail}). Subject: ${workflowInquiry.subject}.`,
    ...workflowInquiry.prompts.map(prompt => `- ${prompt}`),
    'The inquiry is an email draft for the sender to review and send.',
  ].join('\n\n');
  const urls = [`${origin}/`, ...entries.map(story => origin + storyPath(story.id))];
  return {
    'llms.txt': `# MerQato Digital\n\n> ${intro}\n\n## Start with the ICM context\n\n- [Website](${origin}/)\n- [What are ICM files?](${origin}/#icm)\n${resources.split('\n').slice(1).join('\n')}\n`,
    'index.md': `# MerQato Digital — ICM context\n\n${intro}\n\n${fit}\n\n${instructions}\n\n${inquiry}\n\n## Field Notes\n\n${episodes}\n\n## Resources\n\n${resources}\n`,
    'rss.xml': generateRssXml(entries, origin),
    'mcp.json': JSON.stringify({
      name: 'MerQato Digital',
      description: 'Public site capabilities manifest. No MCP server endpoint is advertised.',
      site: origin,
      resources: siteResources.filter(resource => resource.path !== '/mcp.json').map(resource => ({
        name: resource.label, uri: origin + resource.path, mimeType: resource.type,
      })),
      inquiry: { transport: 'email', recipient: header.contactEmail, subject: workflowInquiry.subject, prompts: workflowInquiry.prompts, draftUri: draftHref, senderReview: true },
    }, null, 2) + '\n',
    'robots.txt': `User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`,
    'sitemap.xml': `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(url => `  <url><loc>${url}</loc></url>`).join('\n')}\n</urlset>\n`,
  };
}
