import publishedStories from './publishedStories.json' with { type: 'json' };
import type { SiteConfig, StoryCategory, StoryEntry } from '../types/site';

export const CATEGORY_LABELS: Record<StoryCategory | 'all', string> = {
  all: 'All Stories',
  'now-data-models': 'Now · Data & Models',
  'merqato-platform': 'merQato.digital',
  'solar-offgrid': 'Solar & Off-Grid',
  'permitting-lgu': 'Permits & Governance',
};

export const POSTHOG_NOTICE =
  'Privacy & Analytics Notice: This site uses PostHog, a product analytics tool, to understand aggregate visits and which pages and tools are useful. We use cookies/local storage to count visits accurately; session recording is off and form values are not captured. We do not use analytics for advertising or sell this data.';

export const ZERO_TELEMETRY_NOTICE =
  'Open-Source & Zero-Telemetry Notice: Published using open web standards with zero third-party analytics trackers, zero Google or Gemini API keys, and full RSS / Markdown portability.';

export const DEFAULT_SITE_CONFIG: SiteConfig = {
  header: {
    brandMain: 'merQato',
    brandAccent: '.digital',
    navLinks: [
      { id: 'nav-services', label: 'Services', href: '#services' },
      { id: 'nav-timeline', label: 'Field Notes', href: '#timeline' },
      { id: 'nav-pillars', label: 'Proof', href: '#pillars' },
      { id: 'nav-tools', label: 'Free Tools', href: '#free-tools' },
      { id: 'nav-gallery', label: 'Gallery', href: '#gallery' },
    ],
    ctaLabel: 'Get in Touch',
    contactEmail: 'david@merqato.digital',
  },
  clock: {
    enabled: true,
    hour12: true,
    displaySeconds: false,
    zones: [
      { id: 'tz-palawan', label: 'Palawan Island', timeZone: 'Asia/Manila' },
      { id: 'tz-london', label: 'London', timeZone: 'Europe/London' },
      { id: 'tz-texas', label: 'Texas', timeZone: 'America/Chicago' },
    ],
  },
  timeline: {
    kicker: 'Chronological Field Log',
    heading: 'Stories & Field Updates',
  },
  techStack: {
    enabled: true,
    mastheadSubtitle: 'BUILD · AUTOMATE · SCALE',
    sectionTitle: 'TECHNOLOGY STACK & PLATFORM ECOSYSTEM',
    bannerText: 'THE ICM (INTERPRETABLE CONTEXT METHODOLOGY) & INFRASTRUCTURE ENGINE BEHIND MERQATO',
    aiPlatforms: [
      {
        id: 'ai-openai',
        name: 'OpenAI',
        subtitle: 'CHATGPT · CODEX · WORK',
        description: 'Primary development, coding, engineering and complex tasks.',
        logoPreset: 'openai',
        url: 'https://openai.com',
      },
      {
        id: 'ai-anthropic',
        name: 'Anthropic',
        subtitle: 'CLAUDE · CODE',
        description: 'Parallel development, reviews, documentation and analysis.',
        logoPreset: 'anthropic',
        url: 'https://www.anthropic.com',
      },
      {
        id: 'ai-gemini',
        name: 'Gemini',
        subtitle: 'GEMINI · ICM STUDIO',
        description: 'Alternative development, research and creative work.',
        logoPreset: 'gemini',
        url: 'https://gemini.google.com',
      },
      {
        id: 'ai-deepseek',
        name: 'DeepSeek',
        subtitle: 'FLASH · V4 PRO',
        description: 'Cost-efficient ICM (Interpretable Context Methodology) for routine and production workloads.',
        logoPreset: 'deepseek',
        url: 'https://www.deepseek.com',
      },
      {
        id: 'ai-grok',
        name: 'Grok',
        subtitle: 'GROK · BUILD · AGENTS',
        description: 'Additional coding, agents and experimentation.',
        logoPreset: 'grok',
        url: 'https://grok.com',
      },
      {
        id: 'ai-medgemma',
        name: 'MedGemma 2',
        subtitle: 'HEALTH · MEDICAL ICM',
        description: 'Google open models for medical and health applications.',
        logoPreset: 'medgemma',
        url: 'https://developers.google.com/health-ai-developer-foundations/medgemma',
      },
      {
        id: 'ai-inkling',
        name: 'Inkling',
        subtitle: 'THINKING MACHINES',
        description: 'Flagship model from Thinking Machines for deep reasoning and agentic work.',
        logoPreset: 'inkling',
        url: 'https://thinkingmachines.ai',
      },
      {
        id: 'ai-mistral',
        name: 'Mistral',
        subtitle: 'MISTRAL LARGE · CODE',
        description: 'Enterprise-grade models for coding, reasoning and private deployment.',
        logoPreset: 'mistral',
        url: 'https://mistral.ai',
      },
    ],
    automations: [
      {
        id: 'auto-opencode',
        name: 'OpenCode',
        description: 'Open-source AI coding agent — the harness behind our builds.',
        logoPreset: 'opencode',
        url: 'https://opencode.ai/',
      },
      {
        id: 'auto-hermes',
        name: 'Hermes Agent',
        description: 'Orchestrates tasks, coordinates tools and automates business workflows.',
        logoPreset: 'hermes',
        url: 'https://hermesagent.com/',
      },
      {
        id: 'auto-coolify',
        name: 'Coolify',
        description: 'Self-hosted deployment and application management.',
        logoPreset: 'coolify',
        url: 'https://coolify.io',
      },
      {
        id: 'auto-cloudflare',
        name: 'Cloudflare',
        description: 'Security, CDN, DNS and performance protection.',
        logoPreset: 'cloudflare',
        url: 'https://www.cloudflare.com',
      },
    ],
    infrastructure: [
      {
        id: 'infra-upcloud',
        name: 'UpCloud',
        role: 'CLOUD VPS (SINGAPORE)',
        logoPreset: 'upcloud',
        url: 'https://upcloud.com',
      },
      {
        id: 'infra-postgres',
        name: 'PostgreSQL',
        role: 'PRIMARY DATABASE',
        logoPreset: 'postgresql',
        url: 'https://www.postgresql.org',
      },
      {
        id: 'infra-redis',
        name: 'Redis®',
        role: 'QUEUES & CACHING',
        logoPreset: 'redis',
        url: 'https://redis.io',
      },
      {
        id: 'infra-github',
        name: 'Forgejo 17.0',
        role: 'SELF-HOSTED, LIGHTWEIGHT, OPEN-SOURCE SOFTWARE FORGE',
        logoPreset: 'forgejo',
        url: 'https://forgejo.org/',
      },
      {
        id: 'infra-vercel',
        name: 'Vercel',
        role: 'FRONT-END DEPLOYMENT',
        logoPreset: 'vercel',
        url: 'https://vercel.com',
      },
      {
        id: 'infra-ollama',
        name: 'Ollama',
        role: 'LOCAL ICM (INTERPRETABLE CONTEXT METHODOLOGY) MODELS (PRIVACY TASKS)',
        logoPreset: 'ollama',
        url: 'https://ollama.com',
      },
    ],
  },
  gallery: {
    kicker: 'Field Photographs',
    heading: 'Gallery',
    images: [],
  },
  footer: {
    tagline:
      'Built off-grid on Palawan Island. Operating hospitality commerce, regulatory execution, and open-source data security systems between Palawan and Vietnam.',
    copyrightText: '© 2026 merQato.digital. All rights reserved.',
    regulatoryDisclaimer:
      'Regulatory & Field Disclaimer: Articles regarding DENR Environmental Compliance Certificates (ECC), LGU permitting, SEC registration, BIR compliance, and solar microgrid builds document firsthand operational experience in the Philippines and do not constitute formal legal, tax, or licensed engineering advice.',
    privacyNotice: POSTHOG_NOTICE,
    socials: [
      {
        id: 'soc-linkedin',
        platform: 'linkedin',
        label: 'LinkedIn',
        url: 'https://linkedin.com',
        enabled: true,
      },
      {
        id: 'soc-forgejo',
        platform: 'forgejo',
        label: 'Forgejo',
        url: 'https://forgejo.org',
        enabled: true,
      },
      {
        id: 'soc-x',
        platform: 'x',
        label: 'X.com',
        url: 'https://x.com',
        enabled: true,
      },
    ],
    ourSites: [
      {
        id: 'site-merqato',
        label: 'merQato.digital',
        url: 'https://merqato.digital',
        description: 'Island hospitality commerce & operations platform',
      },
      {
        id: 'site-forgejo',
        label: 'Open Source Repositories',
        url: 'https://forgejo.org',
        description: 'Self-hosted code, documentation, and field tools',
      },
    ],
  },
  stories: publishedStories as StoryEntry[],
};

export function generateRssXml(stories: StoryEntry[], origin = 'https://merqato.digital'): string {
  const cdata = (value: string) => value.replaceAll(']]>', ']]]]><![CDATA[>');
  const items = stories
    .map(
      (story) => `    <item>
      <title><![CDATA[${cdata(story.issueNumber + ': ' + story.title)}]]></title>
      <link>${origin}/stories/${encodeURIComponent(story.id)}</link>
      <guid isPermaLink="false">${encodeURIComponent(story.id)}</guid>
      <pubDate>${new Date(story.isoDate).toUTCString()}</pubDate>
      <category>${story.category}</category>
      <description><![CDATA[${cdata(story.summary)}]]></description>
    </item>`
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>merQato.digital — Stories &amp; Field Notes</title>
    <link>${origin}/</link>
    <description>Chronological stories from building off-grid solar resorts and navigating ECC, LGU, SEC, and BIR in Palawan to open-source data security and local models.</description>
    <language>en-us</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
${items}
  </channel>
</rss>`;
}

export function storyToMarkdown(story: StoryEntry): string {
  const notes = story.fieldNotes
    .map((n) => `- **${n.label}**: ${n.detail}`)
    .join('\n');

  return `# ${story.title}

*${story.issueNumber} — ${story.dateLabel} · ${story.location} · ${story.readTime}*
Tags: ${story.tags.join(', ')}

> ${story.pullQuote}

${(story.actionLinks ?? []).map(l=>`[${l.label}](${l.url})`).join(' · ')}

${story.bodyMarkdown ?? story.paragraphs.join('\n\n')}

${story.technicalMarkdown ? '## Technical & Developer Notes\n\n'+story.technicalMarkdown : ''}

## Field Notes
${notes}
`;
}
