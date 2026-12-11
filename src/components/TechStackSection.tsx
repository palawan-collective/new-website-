import React from 'react';
import { ArrowUpRight, Cog, Infinity as InfinityIcon, Layers, ShieldCheck } from 'lucide-react';
import type { TechStackConfig } from '../types/site';
import { DEFAULT_SITE_CONFIG } from '../data/defaultSite';

interface TechStackSectionProps {
  config: TechStackConfig;
}

const PRINCIPLES = [
  {
    title: 'PRIVACY FIRST',
    description: 'Client data protection and proper access controls.',
    icon: ShieldCheck,
  },
  {
    title: 'COST OPTIMIZED',
    description: 'The right model for the right task.',
    icon: Layers,
  },
  {
    title: 'SELF-HOSTED CONTROL',
    description: 'Own the stack, reduce dependency and scale freely.',
    icon: Cog,
  },
  {
    title: 'BUILD ONCE, REUSE',
    description: 'Turn working solutions into repeatable products.',
    icon: InfinityIcon,
  },
];

const defaultStack = DEFAULT_SITE_CONFIG.techStack;

/** Where a platform actually runs, when the saved entry does not say. */
const PLATFORM_ENVIRONMENTS: Record<string, string> = {
  'infra-upcloud': 'Singapore',
  'infra-postgres': 'Our VPS',
  'infra-redis': 'Our VPS',
  'infra-forgejo': 'Our VPS · private',
  'infra-github': 'Our VPS · private',
  'infra-vercel': 'Global edge',
  'infra-ollama': 'Local machine',
};

type Row = { id: string; cells: React.ReactNode[]; url?: string };
type Column = { label: string; width?: string; labelOnMobile?: boolean };

interface StackRowInput {
  id: string;
  layer: string;
  name: string;
  role: string;
  where: string;
  url?: string;
}

function stackRows(config: TechStackConfig): StackRowInput[] {
  const shown = <T extends { enabled?: boolean }>(list: T[] = []) => list.filter((entry) => entry.enabled !== false);
  const rows: StackRowInput[] = [];

  for (const entry of shown(config.aiPlatforms)) {
    rows.push({
      id: entry.id,
      layer: 'Models',
      name: entry.name,
      role: entry.description,
      where: entry.environment || 'Cloud API',
      url: entry.url,
    });
  }
  for (const entry of shown(config.automations)) {
    rows.push({
      id: entry.id,
      layer: 'Automation',
      name: entry.name,
      role: entry.description,
      where: entry.environment || 'Our VPS',
      url: entry.url,
    });
  }
  for (const entry of shown(config.infrastructure)) {
    rows.push({
      id: entry.id,
      layer: 'Platform',
      name: entry.name,
      role: entry.role,
      where: entry.environment || PLATFORM_ENVIRONMENTS[entry.id] || 'Our VPS',
      url: entry.url,
    });
  }

  return rows;
}

const TH =
  'px-4 py-3 text-left text-[10px] font-semibold uppercase tracking-[0.2em] text-[#6F6759] dark:text-[#A99C82]';
const TR =
  'block border-b border-[#161513]/10 px-4 py-4 last:border-b-0 md:table-row md:px-0 md:py-0 dark:border-[#E8DFC8]/10';
const TD = 'block border-0 p-0 md:table-cell md:px-4 md:py-4 md:align-top';
const MOBILE_LABEL =
  'mt-2 block text-[9px] font-semibold uppercase tracking-[0.2em] text-[#8B8172] md:hidden dark:text-[#B0A48A]';

function DataTable({
  caption,
  columns,
  rows,
  emptyText,
}: {
  caption: string;
  columns: Column[];
  rows: Row[];
  emptyText: string;
}) {
  if (!rows.length) {
    return <p className="mt-4 text-sm text-[#494238] dark:text-[#C8BEA8]">{emptyText}</p>;
  }
  return (
    <div className="mt-4 border border-[#161513]/15 md:mt-5 dark:border-[#E8DFC8]/15">
      <table className="w-full border-collapse text-left">
        <caption className="sr-only">{caption}</caption>
        <thead className="hidden md:table-header-group">
          <tr className="border-b border-[#161513]/20 dark:border-[#E8DFC8]/20">
            {columns.map((column) => (
              <th
                key={column.label}
                scope="col"
                className={`${TH} ${column.width ?? ''}`}
              >
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className={TR}>
              {row.cells.map((cell, index) => (
                <td key={columns[index]?.label ?? index} className={TD}>
                  {index > 0 && columns[index]?.labelOnMobile && (
                    <span className={MOBILE_LABEL}>{columns[index].label}</span>
                  )}
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export const TechStackSection: React.FC<TechStackSectionProps> = ({ config }) => {
  if (!config.enabled) return null;

  const systemRows: Row[] = stackRows(config).map((row) => ({
    id: row.id,
    url: row.url,
    cells: [
      <span key="layer" className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-[#D6001C] dark:text-[#FF5468]">
        {row.layer}
      </span>,
      <span key="name" className="flex items-baseline gap-1.5 font-display text-lg font-semibold leading-snug">
        {row.name}
        {row.url && <ArrowUpRight className="h-3.5 w-3.5 shrink-0 self-center text-[#D6001C] dark:text-[#FF5468]" aria-hidden="true" />}
      </span>,
      <span key="role" className="block text-sm leading-relaxed text-[#494238] dark:text-[#C8BEA8]">
        {row.role}
      </span>,
      <span key="where" className="block font-mono text-[11px] uppercase leading-relaxed tracking-[0.12em] text-[#6F6759] dark:text-[#A99C82]">
        {row.where}
      </span>,
    ],
  }));

  const codeRows: Row[] = (config.codeTree ?? defaultStack.codeTree ?? [])
    .filter((entry) => entry.enabled !== false)
    .map((entry) => ({
      id: entry.id,
      cells: [
        <span key="name" className="font-display text-lg font-semibold leading-snug">{entry.name}</span>,
        <span key="purpose" className="block text-sm leading-relaxed text-[#494238] dark:text-[#C8BEA8]">{entry.purpose}</span>,
        <span key="location" className="block font-mono text-[11px] uppercase leading-relaxed tracking-[0.12em] text-[#6F6759] dark:text-[#A99C82]">
          {entry.location}
        </span>,
      ],
    }));

  return (
    <section id="stack" className="scroll-mt-[128px] bg-[#F5F0E6] text-[#161513] dark:bg-[#080808] dark:text-[#E8DFC8]">
      <div className="mx-auto max-w-[1200px] px-4 py-10 sm:px-8 sm:py-16">
        <header className="grid items-center gap-5 md:grid-cols-[1.4fr_1fr]">
          <div>
            <p className="font-display text-xl sm:text-2xl">
              <span className="text-[#D6001C] dark:text-[#FF5468]">MerQato Digital</span> / <em>Field Notes</em>
            </p>
            <h2 className="mt-3 font-display text-5xl font-semibold leading-none tracking-tight sm:text-[4.5rem]">
              {config.sectionTitle === defaultStack.sectionTitle ? 'Technology Stack' : config.sectionTitle}
            </h2>
          </div>
          <img
            src="/assets/field-notes/technology-stack.webp"
            width="555"
            height="293"
            alt=""
            loading="lazy"
            className="w-full max-w-sm md:ml-auto"
          />
        </header>

        <div className="mt-9 sm:mt-12">
          <h3 className="flex items-center gap-4 font-display text-xl font-bold tracking-wide uppercase sm:text-2xl">
            Stack
            <span className="h-px flex-1 bg-[#D6001C]" aria-hidden="true" />
          </h3>
          <DataTable
            caption="Technology stack: each layer, the tool that fills it, what it does and where it runs."
            columns={[
              { label: 'Layer', width: 'md:w-[14%]' },
              { label: 'Tool', width: 'md:w-[24%]' },
              { label: 'Function', width: 'md:w-[38%]', labelOnMobile: true },
              { label: 'Where it runs', width: 'md:w-[24%]', labelOnMobile: true },
            ]}
            rows={systemRows}
            emptyText="Stack details are being updated."
          />
        </div>

        <div className="mt-10 sm:mt-12">
          <h3 className="flex items-center gap-4 font-display text-xl font-bold tracking-wide uppercase sm:text-2xl">
            Code Tree
            <span className="h-px flex-1 bg-[#D6001C]" aria-hidden="true" />
          </h3>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#494748] dark:text-[#C8BEA8]">
            Every project lives in our own Forgejo instance. Source stays private until a project is released.
          </p>
          <DataTable
            caption="Code tree: each project, what it is and where it runs."
            columns={[
              { label: 'Project', width: 'md:w-[24%]' },
              { label: 'What it is', width: 'md:w-[50%]', labelOnMobile: true },
              { label: 'Runs at', width: 'md:w-[26%]', labelOnMobile: true },
            ]}
            rows={codeRows}
            emptyText="Project list is being updated."
          />
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 border-t border-[#D6001C] pt-7 sm:grid-cols-2 lg:grid-cols-4">
          {PRINCIPLES.map(({ title, description, icon: Icon }) => (
            <div key={title} className="flex items-start gap-3">
              <Icon className="h-5 w-5 shrink-0 text-[#D6001C] dark:text-[#FF5468]" aria-hidden="true" />
              <div>
                <h4 className="text-sm font-semibold tracking-wide">{title}</h4>
                <p className="mt-1 text-sm text-[#494238] dark:text-[#C8BEA8]">{description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
