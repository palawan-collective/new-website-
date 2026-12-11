export type StoryCategory =
  | 'now-data-models'
  | 'merqato-platform'
  | 'solar-offgrid'
  | 'permitting-lgu';

export type IllustrationKey =
  | 'sovereign-node'
  | 'laptop-route'
  | 'fingerprint-security'
  | 'hospitality-ledger'
  | 'compliance-seal'
  | 'ecc-coastal'
  | 'community-compass'
  | 'solar-microgrid';

export interface StoryMedia {
  kind: 'image' | 'video';
  alt: string;
  source: { kind: 'file'; key: string; name: string } | { kind: 'url'; url: string };
}

export interface StoryEntry {
  visible?: boolean;
  featured?: boolean;
  media?: StoryMedia;
  id: string;
  issueNumber: string;
  dateLabel: string;
  isoDate: string;
  location: string;
  era: 'Now' | 'Platform' | 'Field Build';
  category: StoryCategory;
  tags: string[];
  title: string;
  highlightWord?: string;
  summary: string;
  readTime: string;
  illustration: IllustrationKey;
  pullQuote: string;
  paragraphs: string[];
  bodyMarkdown?: string;
  technicalMarkdown?: string;
  actionLinks?: { label: string; url: string }[];
  fieldNotes: {
    label: string;
    detail: string;
  }[];
}

export interface NavLinkItem {
  id: string;
  label: string;
  href: string;
}

export interface TimeZoneEntry {
  id: string;
  label: string;
  timeZone: string;
}

export interface ClockConfig {
  enabled: boolean;
  hour12: boolean;
  displaySeconds: boolean;
  zones: TimeZoneEntry[];
}

export interface HeaderConfig {
  brandMain: string;
  brandAccent: string;
  navLinks: NavLinkItem[];
  ctaLabel: string;
  contactEmail: string;
}

export type SocialPlatform = 'linkedin' | 'forgejo' | 'x';

export interface SocialLinkItem {
  id: string;
  platform: SocialPlatform;
  label: string;
  url: string;
  enabled: boolean;
}

export interface CustomSiteLink {
  id: string;
  label: string;
  url: string;
  description: string;
}

export interface FooterConfig {
  tagline: string;
  copyrightText: string;
  regulatoryDisclaimer: string;
  privacyNotice: string;
  socials: SocialLinkItem[];
  ourSites: CustomSiteLink[];
}

export interface TimelineConfig {
  heading: string;
  kicker: string;
}

export type EcosystemLogoPreset =
  | 'openai'
  | 'anthropic'
  | 'gemini'
  | 'deepseek'
  | 'grok'
  | 'medgemma'
  | 'inkling'
  | 'mistral'
  | 'hermes'
  | 'opencode'
  | 'coolify'
  | 'cloudflare'
  | 'upcloud'
  | 'postgresql'
  | 'redis'
  | 'forgejo'
  | 'vercel'
  | 'ollama'
  | 'generic';

export interface AiPlatformEntry {
  id: string;
  name: string;
  subtitle: string;
  description: string;
  logoPreset: EcosystemLogoPreset;
  customImage?: string;
  /** Optional vendor website — the logo/name link here (opens in a new tab). */
  url?: string;
  /** Where this runs, shown in the stack table's environment column. */
  environment?: string;
  /** Shown on the site unless explicitly false (legacy configs default to shown). */
  enabled?: boolean;
}

export interface AutomationAgentEntry {
  id: string;
  name: string;
  description: string;
  logoPreset: EcosystemLogoPreset;
  customImage?: string;
  /** Optional vendor website — the logo/name link here (opens in a new tab). */
  url?: string;
  /** Where this runs, shown in the stack table's environment column. */
  environment?: string;
  /** Shown on the site unless explicitly false (legacy configs default to shown). */
  enabled?: boolean;
}

export interface InfraSystemEntry {
  id: string;
  name: string;
  role: string;
  logoPreset: EcosystemLogoPreset;
  customImage?: string;
  /** Optional vendor website — the logo/name link here (opens in a new tab). */
  url?: string;
  /** Where this runs, shown in the stack table's environment column. */
  environment?: string;
  /** Shown on the site unless explicitly false (legacy configs default to shown). */
  enabled?: boolean;
}

export interface CodeTreeEntry {
  id: string;
  name: string;
  purpose: string;
  location: string;
  /** Shown on the site unless explicitly false. */
  enabled?: boolean;
}

export interface TechStackConfig {
  enabled: boolean;
  mastheadSubtitle: string;
  sectionTitle: string;
  bannerText: string;
  aiPlatforms: AiPlatformEntry[];
  automations: AutomationAgentEntry[];
  infrastructure: InfraSystemEntry[];
  /** Repository / project inventory rendered under the stack table. */
  codeTree?: CodeTreeEntry[];
}

export interface GalleryImage {
  id: string;
  /** Image source: uploaded-photo data URL or an external URL. */
  src: string;
  caption: string;
  /** Shown on the site unless explicitly false. */
  enabled?: boolean;
}

export interface GalleryConfig {
  kicker: string;
  heading: string;
  images: GalleryImage[];
}

export interface SiteConfig {
  header: HeaderConfig;
  clock: ClockConfig;
  timeline: TimelineConfig;
  techStack: TechStackConfig;
  gallery: GalleryConfig;
  footer: FooterConfig;
  stories: StoryEntry[];
}
