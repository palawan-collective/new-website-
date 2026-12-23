/**
 * Tool registry — shared types and display helpers.
 *
 * One record describes one public tool or business solution. The same fields
 * drive the /tools and /solutions pages, the agent desk, /tools.json,
 * /llms.txt, /index.md, /mcp.json, the sitemap and schema.org JSON-LD.
 *
 * Server-only data (draft/published snapshots, change log) lives in D1 and is
 * managed through /api/admin/tools. Nothing here talks to the database.
 */

export type ToolKind = 'free-tool' | 'business-solution';
export type ToolAccess = 'free' | 'paid' | 'quote';
export type ToolStatus = 'draft' | 'live' | 'archived';
export type ToolAvailability = 'live' | 'beta' | 'in-development';
export type SetupType = 'none' | 'included' | 'fixed' | 'from' | 'quote';
export type CurrencyCode = 'PHP' | 'USD' | 'EUR' | 'GBP' | 'AUD' | 'SGD';
export type PricePeriod = '' | 'month' | 'year' | 'one-time';

export interface ToolFeature {
  name: string;
  description: string;
  icon?: string;
}

export interface ToolChild {
  name: string;
  description: string;
  url?: string;
  icon?: string;
}

export interface ToolRecord {
  slug: string;
  kind: ToolKind;
  name: string;
  /** Short category label, e.g. "Editors" or "Accounting · agents". */
  eyebrow: string;
  /** One plain sentence shown on cards, tables and manifests. */
  tagline: string;
  /** Longer plain description shown on the tool page. */
  description: string;
  /** Primary action label; falls back to "Open <name>". */
  ctaLabel: string;
  /** Up to four short display facts, e.g. "Runs in your browser". */
  chips: string[];
  /** Optional big editorial figure, e.g. "96 tools" or "3 editors". */
  highlight: string;
  /** Where the tool opens. Empty when the product has no public URL yet. */
  url: string;
  /** Path under /assets, e.g. /assets/tools/binturong.webp */
  icon: string;
  access: ToolAccess;
  priceAmount: number | null;
  priceCurrency: CurrencyCode;
  pricePeriod: PricePeriod;
  priceNote: string;
  /** False keeps an unapproved amount out of every public surface. */
  priceApproved: boolean;
  setupType: SetupType;
  setupAmount: number | null;
  setupCurrency: CurrencyCode;
  setupApproved: boolean;
  availability: ToolAvailability;
  /** When false the record is left out of /tools.json, /llms.txt, etc. */
  agentPublishable: boolean;
  features: ToolFeature[];
  /** Grouped entries, e.g. the three Bangka Studio editors. */
  children: ToolChild[];
  inputs: string[];
  outputs: string[];
  dataHandling: string;
  version: string;
  sortOrder: number;
  lastUpdated: string;
}

export interface AdminToolRow {
  id: string;
  status: ToolStatus;
  draft: ToolRecord;
  published: ToolRecord | null;
  dirty: boolean;
  updatedAt: string;
  publishedAt: string | null;
}

export interface ToolChangeEntry {
  id: string;
  toolId: string;
  action: string;
  actor: string;
  summary: string;
  createdAt: string;
}

export const TOOL_KINDS: { value: ToolKind; label: string }[] = [
  { value: 'free-tool', label: 'Free tool' },
  { value: 'business-solution', label: 'Business solution (for sale)' },
];

export const TOOL_ACCESS: { value: ToolAccess; label: string }[] = [
  { value: 'free', label: 'Free' },
  { value: 'paid', label: 'Paid' },
  { value: 'quote', label: 'By quote' },
];

export const TOOL_AVAILABILITY: { value: ToolAvailability; label: string }[] = [
  { value: 'live', label: 'Available now' },
  { value: 'beta', label: 'Beta' },
  { value: 'in-development', label: 'In development' },
];

export const SETUP_TYPES: { value: SetupType; label: string }[] = [
  { value: 'none', label: 'None — self-serve' },
  { value: 'included', label: 'Included' },
  { value: 'fixed', label: 'Fixed price' },
  { value: 'from', label: 'Starting at' },
  { value: 'quote', label: 'By quote' },
];

export const CURRENCIES: CurrencyCode[] = ['PHP', 'USD', 'EUR', 'GBP', 'AUD', 'SGD'];

export const PRICE_PERIODS: { value: PricePeriod; label: string }[] = [
  { value: '', label: 'No period' },
  { value: 'month', label: 'Per month' },
  { value: 'year', label: 'Per year' },
  { value: 'one-time', label: 'One-time' },
];

export const STATUS_LABELS: Record<ToolStatus, string> = {
  draft: 'Draft',
  live: 'Live',
  archived: 'Archived',
};

export const KIND_LABELS: Record<ToolKind, string> = {
  'free-tool': 'Free tool',
  'business-solution': 'Business solution',
};

export const AVAILABILITY_LABELS: Record<ToolAvailability, string> = {
  live: 'Available',
  beta: 'Beta',
  'in-development': 'In development',
};

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function isValidToolSlug(value: string): boolean {
  return SLUG_PATTERN.test(value) && value.length >= 2 && value.length <= 60;
}

export function slugifyToolName(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/g, '');
}

export function formatMoney(amount: number, currency: CurrencyCode): string {
  try {
    return new Intl.NumberFormat('en-PH', {
      style: 'currency',
      currency,
      maximumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toLocaleString('en-US')}`;
  }
}

const PERIOD_SUFFIX: Record<PricePeriod, string> = {
  '': '',
  month: ' / month',
  year: ' / year',
  'one-time': ' one-time',
};

/** Public-facing price line. Unapproved or missing amounts never render. */
export function priceLabel(tool: ToolRecord): string {
  if (tool.access === 'free') return 'Free';
  if (tool.access === 'paid' && tool.priceApproved && typeof tool.priceAmount === 'number' && Number.isFinite(tool.priceAmount)) {
    return formatMoney(tool.priceAmount, tool.priceCurrency) + PERIOD_SUFFIX[tool.pricePeriod];
  }
  return 'Request a quote';
}

export function priceIsPublic(tool: ToolRecord): boolean {
  return tool.access === 'paid' && tool.priceApproved && typeof tool.priceAmount === 'number' && Number.isFinite(tool.priceAmount);
}

/** Public-facing setup line. */
export function setupLabel(tool: ToolRecord): string {
  if (tool.setupType === 'none') return 'Set it up yourself';
  if (tool.setupType === 'included') return 'Included';
  if ((tool.setupType === 'fixed' || tool.setupType === 'from') && tool.setupApproved && typeof tool.setupAmount === 'number' && Number.isFinite(tool.setupAmount)) {
    const amount = formatMoney(tool.setupAmount, tool.setupCurrency);
    return tool.setupType === 'from' ? `From ${amount} setup` : `${amount} setup`;
  }
  return 'Ask for a quote';
}

export function availabilityLabel(tool: ToolRecord): string {
  return AVAILABILITY_LABELS[tool.availability];
}

export function toolPath(tool: Pick<ToolRecord, 'kind' | 'slug'>): string {
  return tool.kind === 'business-solution' ? `/solutions/${tool.slug}/` : `/tools/${tool.slug}/`;
}

export function toolListPath(tool: Pick<ToolRecord, 'kind'>): string {
  return tool.kind === 'business-solution' ? '/solutions/' : '/tools/';
}

export function emptyTool(kind: ToolKind = 'free-tool'): ToolRecord {
  const isSolution = kind === 'business-solution';
  return {
    slug: '',
    kind,
    name: '',
    eyebrow: '',
    tagline: '',
    description: '',
    ctaLabel: '',
    chips: [],
    highlight: '',
    url: '',
    icon: '',
    access: isSolution ? 'quote' : 'free',
    priceAmount: null,
    priceCurrency: 'PHP',
    pricePeriod: '',
    priceNote: '',
    priceApproved: false,
    setupType: isSolution ? 'quote' : 'none',
    setupAmount: null,
    setupCurrency: 'PHP',
    setupApproved: false,
    availability: isSolution ? 'in-development' : 'live',
    agentPublishable: true,
    features: [],
    children: [],
    inputs: [],
    outputs: [],
    dataHandling: '',
    version: '1.0',
    sortOrder: 100,
    lastUpdated: '',
  };
}

export function cleanLineList(value: unknown, limit = 12, maxLength = 220): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === 'string')
    .map((item) => item.trim().slice(0, maxLength))
    .filter(Boolean)
    .slice(0, limit);
}

export function cleanText(value: unknown, limit: number): string {
  return typeof value === 'string'
    ? value.replace(/\r\n?/g, '\n').replace(/\u0000/g, '').trim().slice(0, limit)
    : '';
}

function cleanUrl(value: unknown, allowRelative = false): string {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  if (!trimmed) return '';
  if (allowRelative && trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed.slice(0, 300);
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return '';
    return parsed.toString().slice(0, 500);
  } catch {
    return '';
  }
}

function cleanNumber(value: unknown, min: number, max: number): number | null {
  if (value === null || value === undefined || value === '') return null;
  const parsed = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(parsed) || parsed < min || parsed > max) return null;
  return Math.round(parsed * 100) / 100;
}

function cleanCurrency(value: unknown): CurrencyCode {
  return CURRENCIES.includes(value as CurrencyCode) ? (value as CurrencyCode) : 'PHP';
}

function cleanFeatures(value: unknown): ToolFeature[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item): ToolFeature | null => {
      if (!item || typeof item !== 'object') return null;
      const raw = item as Record<string, unknown>;
      const name = cleanText(raw.name, 80);
      if (!name) return null;
      return {
        name,
        description: cleanText(raw.description, 240),
        ...(cleanUrl(raw.icon, true) ? { icon: cleanUrl(raw.icon, true) } : {}),
      };
    })
    .filter((item): item is ToolFeature => Boolean(item))
    .slice(0, 12);
}

function cleanChildren(value: unknown): ToolChild[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item): ToolChild | null => {
      if (!item || typeof item !== 'object') return null;
      const raw = item as Record<string, unknown>;
      const name = cleanText(raw.name, 80);
      if (!name) return null;
      const url = cleanUrl(raw.url);
      const icon = cleanUrl(raw.icon, true);
      return {
        name,
        description: cleanText(raw.description, 240),
        ...(url ? { url } : {}),
        ...(icon ? { icon } : {}),
      };
    })
    .filter((item): item is ToolChild => Boolean(item))
    .slice(0, 12);
}

/** Normalize unknown input into a safe ToolRecord. Never trusts client shapes. */
export function normalizeTool(input: unknown, slugOverride?: string): ToolRecord {
  const raw = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>;
  const kind: ToolKind = raw.kind === 'business-solution' ? 'business-solution' : 'free-tool';
  let access: ToolAccess = raw.access === 'paid' || raw.access === 'quote' || raw.access === 'free' ? raw.access : (kind === 'business-solution' ? 'quote' : 'free');
  if (kind === 'free-tool' && access !== 'free') access = 'free';
  const setupType: SetupType = ['none', 'included', 'fixed', 'from', 'quote'].includes(raw.setupType as string)
    ? (raw.setupType as SetupType)
    : (kind === 'business-solution' ? 'quote' : 'none');
  const availability: ToolAvailability = ['live', 'beta', 'in-development'].includes(raw.availability as string)
    ? (raw.availability as ToolAvailability)
    : 'in-development';
  const slug = cleanText(slugOverride ?? raw.slug, 60).toLowerCase();
  const pricePeriod: PricePeriod = raw.pricePeriod === 'month' || raw.pricePeriod === 'year' || raw.pricePeriod === 'one-time' ? raw.pricePeriod : '';
  const features = cleanFeatures(raw.features);
  const children = cleanChildren(raw.children);
  return {
    slug,
    kind,
    name: cleanText(raw.name, 100),
    eyebrow: cleanText(raw.eyebrow, 60),
    tagline: cleanText(raw.tagline, 200),
    description: cleanText(raw.description, 4000),
    ctaLabel: cleanText(raw.ctaLabel, 48),
    chips: cleanLineList(raw.chips, 4, 60),
    highlight: cleanText(raw.highlight, 40),
    url: cleanUrl(raw.url),
    icon: cleanUrl(raw.icon, true),
    access,
    priceAmount: cleanNumber(raw.priceAmount, 0, 100_000_000),
    priceCurrency: cleanCurrency(raw.priceCurrency),
    pricePeriod,
    priceNote: cleanText(raw.priceNote, 300),
    priceApproved: raw.priceApproved === true || raw.priceApproved === 1,
    setupType,
    setupAmount: cleanNumber(raw.setupAmount, 0, 100_000_000),
    setupCurrency: cleanCurrency(raw.setupCurrency),
    setupApproved: raw.setupApproved === true || raw.setupApproved === 1,
    availability,
    agentPublishable: raw.agentPublishable === false || raw.agentPublishable === 0 ? false : true,
    features,
    children,
    inputs: cleanLineList(raw.inputs, 12, 160),
    outputs: cleanLineList(raw.outputs, 12, 160),
    dataHandling: cleanText(raw.dataHandling, 600),
    version: cleanText(raw.version, 24) || '1.0',
    sortOrder: (() => {
      const n = Number(raw.sortOrder);
      return Number.isFinite(n) ? Math.max(0, Math.min(9999, Math.round(n))) : 100;
    })(),
    lastUpdated: cleanText(raw.lastUpdated, 40),
  };
}

/** Validate a record before it may be published. Returns plain problems. */
export function publishProblems(tool: ToolRecord): string[] {
  const problems: string[] = [];
  if (!isValidToolSlug(tool.slug)) problems.push('Slug must be lowercase letters, numbers and hyphens (2–60 chars).');
  if (!tool.name) problems.push('Name is required.');
  if (!tool.tagline) problems.push('A one-line description is required.');
  if (!tool.description) problems.push('A longer description is required.');
  if (tool.url && !tool.url.startsWith('https://')) problems.push('The launch URL must start with https://.');
  if (tool.kind === 'free-tool' && !tool.url) problems.push('A launch URL (https://…) is required before publishing a free tool.');
  if (tool.kind === 'business-solution' && tool.access === 'free') problems.push('A business solution cannot be published with free access. Set access to paid or by quote.');
  return problems;
}
