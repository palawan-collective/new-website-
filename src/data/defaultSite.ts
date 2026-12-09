import { SiteConfig, StoryCategory, StoryEntry } from '../types/site';

export const CATEGORY_LABELS: Record<StoryCategory | 'all', string> = {
  all: 'All Stories',
  'now-data-models': 'Now · Data & Models',
  'merqato-platform': 'merQato.digital',
  'solar-offgrid': 'Solar & Off-Grid',
  'permitting-lgu': 'Permits & Governance',
};

export const INITIAL_STORIES: StoryEntry[] = [
  {
    id: 'sovereign-data-and-local-models',
    issueNumber: 'N° 08',
    dateLabel: 'December 2026',
    isoDate: '2026-12-05',
    location: 'Palawan Island & Vietnam',
    era: 'Now',
    category: 'now-data-models',
    tags: ['data-security', 'open-source', 'local-models'],
    title: 'Your proof comes from owning your own data and models',
    highlightWord: 'owning your own',
    summary:
      'Why we refuse external API keys and cloud lock-in: running open-weight models, encrypted operational ledgers, and self-hosted Git infrastructure directly from our own stack.',
    readTime: '6 min read',
    illustration: 'sovereign-node',
    pullQuote:
      'If a third party can revoke an API key and silence your operations overnight, you do not own your infrastructure—you are only renting permission.',
    paragraphs: [
      'After years of pouring concrete, wiring solar inverters, and walking paper folders through municipal offices on Palawan Island, moving into software taught me the exact same rule: sovereignty comes from owning the critical path.',
      'Today, our new projects focus on data security and working strictly with our own datasets and local open-weight models. We do not embed Google or Gemini API keys, we do not ship guest ledgers to opaque third-party clouds, and every core workflow is built on open-source software we can inspect, audit, and run offline.',
      'When you operate hospitality properties and regional businesses across island provinces, connectivity fluctuates and privacy obligations are real. Keeping inference, indexing, and encrypted backups under our direct control means the business keeps running even when subsea fiber drops.',
      'Building in the open forces clarity. When there is no proprietary black box to hide behind, every security boundary, schema migration, and model evaluation has to stand on real operational proof.',
    ],
    fieldNotes: [
      {
        label: 'Zero External Keys',
        detail: 'No commercial LLM or third-party cloud API dependencies in production workflows.',
      },
      {
        label: 'Open-Source Stack',
        detail: 'Self-hosted Forgejo repositories, reproducible Linux containers, and open-weight models.',
      },
      {
        label: 'Data Ownership',
        detail: 'Structured operational telemetry stays inside encrypted property-owned volumes.',
      },
    ],
  },
  {
    id: 'laptop-between-palawan-and-vietnam',
    issueNumber: 'N° 07',
    dateLabel: 'October 2026',
    isoDate: '2026-10-14',
    location: 'Palawan · Da Nang · Saigon',
    era: 'Now',
    category: 'now-data-models',
    tags: ['remote-ops', 'palawan', 'vietnam'],
    title: 'Shipping infrastructure from a laptop between Palawan and Vietnam',
    highlightWord: 'Palawan and Vietnam',
    summary:
      'Field notes on designing resilient remote workflows—WireGuard meshes, local-first sync, and lightweight documentation—while working across island coasts and Vietnamese coffee shops.',
    readTime: '5 min read',
    illustration: 'laptop-route',
    pullQuote:
      'Good systems behave the same whether you are sitting next to the battery bank in Palawan or debugging over tethering in Vietnam.',
    paragraphs: [
      'Most days I am on my laptop somewhere on Palawan Island, with regular stretches working out of Vietnam. That rhythm strips away any patience for bloated tooling or fragile development environments.',
      'Everything we write now is designed for low-bandwidth reality: deterministic builds, plain-text markdown logs, SSH over encrypted mesh tunnels, and compact releases that deploy cleanly without gigabytes of container churn.',
      'Just like running a resort three hours from the nearest hardware depot, software built on the road has to be self-healing. If a deployment requires twenty manual steps and constant cloud handshakes, it will fail the moment a typhoon rolls across the Sulu Sea.',
    ],
    fieldNotes: [
      {
        label: 'Primary Base',
        detail: 'Palawan Island — close to live hospitality operations and coastal engineering partners.',
      },
      {
        label: 'Field Corridor',
        detail: 'Vietnam — deep focus blocks for architecture, security auditing, and model evaluation.',
      },
      {
        label: 'Sync Discipline',
        detail: 'Offline-capable local clones synced via self-hosted Git and signed release artifacts.',
      },
    ],
  },
  {
    id: 'hardening-resort-data-security',
    issueNumber: 'N° 06',
    dateLabel: 'May 2026',
    isoDate: '2026-05-19',
    location: 'Palawan Island',
    era: 'Now',
    category: 'now-data-models',
    tags: ['security', 'merqato', 'privacy'],
    title: 'Hardening hospitality data without surveillance SaaS',
    highlightWord: 'data security',
    summary:
      'How we engineered guest identity protection, role-scoped POS permissions, and tamper-evident financial logs inside island hospitality operations.',
    readTime: '7 min read',
    illustration: 'fingerprint-security',
    pullQuote:
      'Guest trust and clean tax records require the same foundation: least-privilege access, encrypted storage at rest, and verifiable audit trails.',
    paragraphs: [
      'Small and mid-sized resorts rarely get enterprise-grade security advice. They are usually handed generic SaaS tools that store passport scans, payment receipts, and staff activity on shared overseas servers.',
      'As we expanded merQato.digital, data security moved to the center of the architecture. Every front-desk terminal, kitchen order display, and accounting export operates on strict role boundaries with zero shared admin passwords.',
      'Audit trails are append-only so daily cash and card reconciliations match BIR reporting cleanly, while guest PII is isolated and rotated automatically rather than sitting indefinitely in spreadsheet downloads.',
    ],
    fieldNotes: [
      {
        label: 'Access Control',
        detail: 'Scoped staff roles across Front Desk, Point of Sale, Housekeeping, and Report Center.',
      },
      {
        label: 'Encrypted Backups',
        detail: 'Automated snapshot rotation with client-held keys rather than vendor-held secrets.',
      },
      {
        label: 'Zero Trackers',
        detail: 'No third-party analytics beacons or behavioral telemetry scripts inside operational tools.',
      },
    ],
  },
  {
    id: 'merqato-digital-island-hospitality',
    issueNumber: 'N° 05',
    dateLabel: 'November 2025',
    isoDate: '2025-11-08',
    location: 'Puerto Princesa & El Nido, Palawan',
    era: 'Platform',
    category: 'merqato-platform',
    tags: ['merqato', 'hospitality', 'operations'],
    title: 'merQato.digital: commerce built inside real island resorts',
    highlightWord: 'merQato.digital',
    summary:
      'Why generic hotel SaaS fails off-grid properties—and how we built a unified front-desk, POS, housekeeping, and occupancy platform tailored to Palawan reality.',
    readTime: '6 min read',
    illustration: 'hospitality-ledger',
    pullQuote:
      'When your front desk, kitchen POS, and daily occupancy numbers speak the same language, island teams stop fighting spreadsheets and start serving guests.',
    paragraphs: [
      'Every feature in merQato.digital came from standing behind a resort counter during peak check-in while generators switched over or internet packets dropped.',
      'Conventional hospitality software assumes fiber broadband, Western tax structures, and separate subscriptions for bookings, restaurant orders, housekeeping, and management reporting. On an island, fragmented tools create blind spots.',
      'We unified Front Desk, Point of Sale, Housekeeping, Report Center, and Message Center into one dark-mode operational surface designed to stay readable in dim evening bars and bright coastal lobbies alike—backed by real occupancy and revenue metrics.',
    ],
    fieldNotes: [
      {
        label: 'Core Modules',
        detail: 'Front Desk · Point of Sale · Housekeeping · Report Center · Message Center.',
      },
      {
        label: 'Live Telemetry',
        detail: 'Real-time occupancy percentage, room turns, and kitchen order tickets.',
      },
      {
        label: 'Origin',
        detail: 'Built in Palawan for real island hospitality operators—not generic SaaS templates.',
      },
    ],
  },
  {
    id: 'sec-bir-corporate-execution',
    issueNumber: 'N° 04',
    dateLabel: 'February 2025',
    isoDate: '2025-02-12',
    location: 'Palawan & Manila, Philippines',
    era: 'Field Build',
    category: 'permitting-lgu',
    tags: ['corporate-law', 'tax-books', 'execution'],
    title: 'Corporate setup (SEC), tax compliance (BIR), and real execution',
    highlightWord: 'execution',
    summary:
      'From Philippine Securities & Exchange Commission (SEC) incorporation and ownership structuring to Bureau of Internal Revenue (BIR) tax mapping, official receipting, and clean POS ledgers.',
    readTime: '8 min read',
    illustration: 'compliance-seal',
    pullQuote:
      'Shortcuts on corporate structure or tax compliance always collect interest later—usually right when you are ready to scale or bring in partners.',
    paragraphs: [
      'Ideas are effortless; lawful, durable execution in the Philippines takes patience and precision. Before a resort welcomes its first paying guest, the corporate and tax spine has to be airtight.',
      'We learned the complete lifecycle firsthand: Securities and Exchange Commission (SEC) incorporation articles and bylaws structured cleanly for land and operations, followed by Bureau of Internal Revenue (BIR) national tax registration, registered books of accounts, authorized official invoicing, and monthly tax filings.',
      'That experience directly shaped how we design commerce software today. Reporting should not be an afterthought bolted on at tax season—every transaction needs clean tax categorization from the second an order hits the kitchen.',
    ],
    fieldNotes: [
      {
        label: 'Corporate Setup (SEC)',
        detail: 'Securities & Exchange Commission incorporation, ownership tables, and annual governance filings.',
      },
      {
        label: 'National Tax (BIR)',
        detail: 'Bureau of Internal Revenue registration, invoicing compliance, and monthly/quarterly tax filings.',
      },
      {
        label: 'Operational Link',
        detail: 'Daily point-of-sale summaries structured to reconcile directly with statutory accounting ledgers.',
      },
    ],
  },
  {
    id: 'ecc-environmental-compliance-palawan',
    issueNumber: 'N° 03',
    dateLabel: 'July 2024',
    isoDate: '2024-07-22',
    location: 'Palawan Coastline, Philippines',
    era: 'Field Build',
    category: 'permitting-lgu',
    tags: ['environmental-clearance', 'coastal', 'ecology'],
    title: 'Coastal environmental clearance (ECC) on Palawan Island',
    highlightWord: 'environmental clearance',
    summary:
      'A practical breakdown of earning a Philippine Environmental Compliance Certificate (ECC) and Palawan conservation clearances through wastewater treatment, setbacks, and low-impact coastal engineering.',
    readTime: '7 min read',
    illustration: 'ecc-coastal',
    pullQuote:
      'Environmental compliance on Palawan is not red tape to dodge—it is the engineering blueprint that keeps your shoreline and reef alive.',
    paragraphs: [
      'Palawan is one of the last ecological frontiers in Southeast Asia, and building responsibly here means navigating both national environmental agency standards (DENR) and Palawan’s own coastal protection zoning.',
      'Securing an Environmental Compliance Certificate (ECC—the mandatory environmental clearance before coastal construction) forced us to prove every detail before clearing a single branch: three-chamber septic and reed-bed greywater filtration, shoreline setback buffers, solid-waste sorting, and low-impact foundations.',
      'Once regulators and neighbors see that you genuinely protect the watershed and reef rather than treating compliance as a checkbox, every inspection becomes collaborative rather than adversarial.',
    ],
    fieldNotes: [
      {
        label: 'Environmental Permits',
        detail: 'Philippine DENR Environmental Compliance Certificate (ECC) and provincial coastal zoning.',
      },
      {
        label: 'Site Engineering',
        detail: 'Permeable pathways, coastal easement setbacks, and closed-loop greywater filtration.',
      },
      {
        label: 'Long-Term Payoff',
        detail: 'Clean groundwater and intact reefs remain the resort’s greatest asset.',
      },
    ],
  },
  {
    id: 'community-lgu-partnerships',
    issueNumber: 'N° 02',
    dateLabel: 'November 2023',
    isoDate: '2023-11-04',
    location: 'Village & Municipal Halls, Palawan',
    era: 'Field Build',
    category: 'permitting-lgu',
    tags: ['municipal-permits', 'community', 'governance'],
    title: 'Permits start with people: working with local governments (LGU) and villages',
    highlightWord: 'local governments',
    summary:
      'Why village council consultations, municipal Local Government Unit (LGU) engineering sign-offs, and hiring local craftspeople turn permitting hurdles into lasting neighborhood alliances.',
    readTime: '6 min read',
    illustration: 'community-compass',
    pullQuote:
      'You never build an island project alone. Respecting village councils and municipal processes early turns neighbors into stewards of what you are building.',
    paragraphs: [
      'Remote land looks quiet on a satellite map, yet every cove has families, fisherfolk, elders, and a Barangay Council who know the weather, tides, and history better than any consultant.',
      'Before pouring footings or filing final Mayor’s Permits, we spent months listening—attending Barangay assemblies, aligning access roads, sourcing timber and masonry labor locally, and walking Municipal Engineering and Fire Safety teams through clear, honest drawings.',
      'That human foundation mattered more than any binder. When storms hit or supply boats ran late, the local community stood beside the project because they helped shape it from day one.',
    ],
    fieldNotes: [
      {
        label: 'Barangay First',
        detail: 'Public consultations, Barangay clearances, and respectful neighbor boundary agreements.',
      },
      {
        label: 'Municipal LGU',
        detail: 'Zoning, Building Permit, Sanitary Permit, Fire Safety Inspection, and Business Permit.',
      },
      {
        label: 'Local Hiring',
        detail: 'Training local carpenters, solar technicians, and hospitality leads inside the build.',
      },
    ],
  },
  {
    id: 'off-grid-solar-resorts-palawan',
    issueNumber: 'N° 01',
    dateLabel: 'March 2023',
    isoDate: '2023-03-15',
    location: 'Palawan Island',
    era: 'Field Build',
    category: 'solar-offgrid',
    tags: ['solar', 'off-grid', 'resorts'],
    title: 'Building off-grid solar resorts from bare coastal land',
    highlightWord: 'off-grid solar',
    summary:
      'The origin chapter: sizing solar arrays, LFP battery banks, typhoon-rated racking, and quiet 24/7 power where the utility grid does not reach.',
    readTime: '9 min read',
    illustration: 'solar-microgrid',
    pullQuote:
      'When guests wake up to ocean breeze and hot espresso with zero generator noise, the solar microgrid has done its job invisibly.',
    paragraphs: [
      'When we started building resorts on Palawan Island, there were no utility poles down our road—just salt air, monsoon squalls, and raw sun. Every kilowatt had to be harvested, stored, and budgeted with discipline.',
      'We engineered hybrid off-grid solar PV arrays paired with Lithium Iron Phosphate (LFP) battery banks, oversized inverter headroom for water pumps and cold storage, and marine-grade corrosion protection across every busbar and conduit.',
      'Running off-grid teaches you systems thinking faster than any textbook. You learn load balancing, thermal margins, preventive maintenance, and redundancy—the exact same engineering mindset we now apply to sovereign servers and data security.',
    ],
    fieldNotes: [
      {
        label: 'Energy Autonomy',
        detail: 'Solar PV + LFP storage sized for multi-day monsoon autonomy with minimal diesel backup.',
      },
      {
        label: 'Coastal Spec',
        detail: '316 stainless hardware, typhoon-braced racking, and elevated inverter rooms.',
      },
      {
        label: 'Systems Lesson',
        detail: 'Physical redundancy in power systems directly inspired our offline-first software design.',
      },
    ],
  },
];

export const DEFAULT_SITE_CONFIG: SiteConfig = {
  header: {
    brandMain: 'merQato',
    brandAccent: '.digital',
    navLinks: [
      { id: 'nav-timeline', label: 'Timeline', href: '#timeline' },
      { id: 'nav-pillars', label: 'Field Work', href: '#pillars' },
      { id: 'nav-stack', label: 'Tech Stack', href: '#stack' },
      { id: 'nav-dispatch', label: 'Dispatch', href: '#dispatch' },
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
        name: 'GitHub',
        role: 'SOURCE CODE & VERSIONING',
        logoPreset: 'github',
        url: 'https://github.com',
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
    privacyNotice:
      'Open-Source & Zero-Telemetry Notice: Published using open web standards with zero third-party analytics trackers, zero Google or Gemini API keys, and full RSS / Markdown portability.',
    socials: [
      {
        id: 'soc-linkedin',
        platform: 'linkedin',
        label: 'LinkedIn',
        url: 'https://linkedin.com',
        enabled: true,
      },
      {
        id: 'soc-github',
        platform: 'github',
        label: 'GitHub',
        url: 'https://github.com',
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
  stories: INITIAL_STORIES,
};

export function generateRssXml(stories: StoryEntry[], origin = 'https://merqato.digital'): string {
  const items = stories
    .map(
      (story) => `    <item>
      <title><![CDATA[${story.issueNumber}: ${story.title}]]></title>
      <link>${origin}/stories/${encodeURIComponent(story.id)}</link>
      <guid isPermaLink="false">${story.id}</guid>
      <pubDate>${new Date(story.isoDate).toUTCString()}</pubDate>
      <category>${story.category}</category>
      <description><![CDATA[${story.summary}]]></description>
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

${story.paragraphs.join('\n\n')}

## Field Notes
${notes}
`;
}
