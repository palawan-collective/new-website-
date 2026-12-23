/**
 * Public tool projections — shared by the Worker (/tools.json, /api/tools)
 * and by the admin preview. Only live, agent-publishable records should be
 * passed in by callers.
 */
import {
  availabilityLabel,
  priceIsPublic,
  priceLabel,
  setupLabel,
  toolPath,
  type ToolRecord,
} from './tools';

export interface PublicToolPrice {
  label: string;
  amount?: number;
  currency?: string;
  period?: string;
}

export interface PublicTool {
  slug: string;
  kind: ToolRecord['kind'];
  name: string;
  eyebrow: string;
  tagline: string;
  description: string;
  page: string;
  url: string | null;
  access: ToolRecord['access'];
  price: PublicToolPrice;
  setup: PublicToolPrice;
  availability: ToolRecord['availability'];
  availabilityLabel: string;
  version: string;
  lastUpdated: string;
  ctaLabel: string;
  chips: string[];
  highlight: string;
  features: { name: string; description: string }[];
  children: { name: string; description: string; url: string | null }[];
  inputs: string[];
  outputs: string[];
  dataHandling: string;
}

export function publicTool(tool: ToolRecord, origin: string): PublicTool {
  const price: PublicToolPrice = { label: priceLabel(tool) };
  if (priceIsPublic(tool)) {
    price.amount = tool.priceAmount as number;
    price.currency = tool.priceCurrency;
    if (tool.pricePeriod) price.period = tool.pricePeriod;
  }
  const setup: PublicToolPrice = { label: setupLabel(tool) };
  const setupPriced =
    (tool.setupType === 'fixed' || tool.setupType === 'from') &&
    tool.setupApproved &&
    typeof tool.setupAmount === 'number' &&
    Number.isFinite(tool.setupAmount);
  if (setupPriced) {
    setup.amount = tool.setupAmount as number;
    setup.currency = tool.setupCurrency;
  }
  return {
    slug: tool.slug,
    kind: tool.kind,
    name: tool.name,
    eyebrow: tool.eyebrow,
    tagline: tool.tagline,
    description: tool.description,
    page: origin + toolPath(tool),
    url: tool.url || null,
    access: tool.access,
    price,
    setup,
    availability: tool.availability,
    availabilityLabel: availabilityLabel(tool),
    version: tool.version,
    lastUpdated: tool.lastUpdated,
    ctaLabel: tool.ctaLabel,
    chips: tool.chips,
    highlight: tool.highlight,
    features: tool.features.map((feature) => ({ name: feature.name, description: feature.description })),
    children: tool.children.map((child) => ({ name: child.name, description: child.description, url: child.url ?? null })),
    inputs: tool.inputs,
    outputs: tool.outputs,
    dataHandling: tool.dataHandling,
  };
}

export function buildToolsManifest(liveTools: ToolRecord[], origin: string, generatedAt: string) {
  const base = origin.replace(/\/+$/, '');
  const publishable = liveTools.filter((tool) => tool.agentPublishable);
  const sortTools = (kind: ToolRecord['kind']) =>
    publishable
      .filter((tool) => tool.kind === kind)
      .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
  return {
    schemaVersion: '1.0',
    generatedAt,
    site: {
      name: 'MerQato Digital',
      url: `${base}/`,
      llms: `${base}/llms.txt`,
      index: `${base}/index.md`,
      mcp: `${base}/mcp.json`,
      toolsManifest: `${base}/tools.json`,
      jwks: `${base}/.well-known/jwks.json`,
      security: `${base}/.well-known/security.txt`,
    },
    freeTools: sortTools('free-tool').map((tool) => publicTool(tool, base)),
    solutions: sortTools('business-solution').map((tool) => publicTool(tool, base)),
  };
}

export type ToolsManifest = ReturnType<typeof buildToolsManifest>;
