export const workflowInquiry = {
  title: 'What’s one task you’d hand off every week?',
  description: 'Tell us how it works today. We’ll help you figure out what can run in the background and what needs your review.',
  subject: 'Workflow inquiry',
  prompts: ['What repeats?', 'Which tools are involved?', 'What needs approval?'],
};

export const siteResources = [
  { path: '/llms.txt', label: 'Site guide', type: 'text/plain' },
  { path: '/rss.xml', label: 'RSS feed', type: 'application/rss+xml' },
  { path: '/index.md', label: 'Services & inquiry guide', type: 'text/markdown' },
  { path: '/mcp.json', label: 'Capabilities manifest', type: 'application/json' },
] as const;
