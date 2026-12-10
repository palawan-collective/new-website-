import React from 'react';
import { ArrowUpRight, Cog, Infinity as InfinityIcon, Layers, ShieldCheck } from 'lucide-react';
import { EcosystemLogoPreset, TechStackConfig } from '../types/site';
import { DEFAULT_SITE_CONFIG } from '../data/defaultSite';
import { renderEcosystemLogo } from './EcosystemLogos';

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
const officialUrls = new Map(
  [...defaultStack.aiPlatforms, ...defaultStack.automations, ...defaultStack.infrastructure]
    .map(({ id, url }) => [id, url]),
);

interface ToolEntry {
  id: string;
  name: string;
  logoPreset: EcosystemLogoPreset;
  customImage?: string;
  enabled?: boolean;
  url?: string;
  description: string;
}

function ToolListing({ entry }: { entry: ToolEntry }) {
  if (entry.id === 'infra-github' || entry.id === 'infra-forgejo') {
    return (
      <li className="flex items-center">
        <a href="https://forgejo.org/" target="_blank" rel="noopener noreferrer" aria-label="Forgejo 17.0 — a self-hosted, lightweight, open-source software forge" className="group block w-full max-w-[340px] py-2 focus-visible:outline-2 focus-visible:outline-[#D6001C] focus-visible:outline-offset-4">
          <svg viewBox="0 0 510 250" className="block w-full h-auto" role="img" aria-label="Forgejo 17.0">
            <g fill="none" strokeWidth="13" strokeLinecap="round" strokeLinejoin="round">
              <path d="M27 111V66Q27 25 79 25" stroke="#FB6500" />
              <circle cx="89" cy="25" r="12" stroke="#FB6500" />
              <path d="M27 130V115Q27 75 79 75" stroke="#D00000" />
              <circle cx="89" cy="75" r="12" stroke="#D00000" />
              <circle cx="27" cy="141" r="12" stroke="#D00000" />
            </g>
            <text x="99" y="153" fontFamily="Jost, sans-serif" fontSize="110" fontWeight="400" letterSpacing="-5" fill="#F96500">orgejo</text>
            <g className="fill-[#161513] dark:fill-[#E8DFC8]" fontFamily="Jost, sans-serif" fontWeight="600" fontSize="17" letterSpacing="-.4">
              <text x="12" y="193" textLength="351" lengthAdjust="spacingAndGlyphs">A SELF-HOSTED, LIGHTWEIGHT,</text>
              <text x="12" y="216" textLength="351" lengthAdjust="spacingAndGlyphs">OPEN-SOURCE SOFTWARE FORGE</text>
            </g>
            <text x="374" y="216" fontFamily="Jost, sans-serif" fontWeight="600" fontSize="57" fill="#D6001C">17.0</text>
          </svg>
        </a>
      </li>
    );
  }
  const url = officialUrls.get(entry.id) || entry.url;
  const logo = (
    <span className="flex w-20 sm:w-24 shrink-0 items-center justify-center">
      {entry.customImage ? (
        <img src={entry.customImage} alt="" loading="lazy" referrerPolicy="no-referrer" className="max-h-14 max-w-full object-contain" />
      ) : (
        renderEcosystemLogo(entry.logoPreset, 'h-12 w-12', true)
      )}
    </span>
  );
  const content = (
    <>
      {logo}
      <div className="min-w-0">
        <span className="flex items-baseline gap-1.5 font-display text-2xl font-semibold leading-tight group-hover:underline underline-offset-4">
          {entry.name}
          {url && <ArrowUpRight className="w-4 h-4 shrink-0 self-center text-[#D6001C] dark:text-[#FF5468]" aria-hidden="true" />}
        </span>
        <p className="mt-1 text-sm leading-relaxed text-[#494238] dark:text-[#C8BEA8]">{entry.description}</p>
      </div>
    </>
  );
  const classes = 'flex h-full items-center gap-3 sm:gap-5 py-2';
  return (
    <li>
      {url ? (
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className={`group ${classes} focus-visible:outline-2 focus-visible:outline-[#D6001C] focus-visible:outline-offset-4`}
        >
          {content}
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      ) : <div className={classes}>{content}</div>}
    </li>
  );
}

export const TechStackSection: React.FC<TechStackSectionProps> = ({ config }) => {
  if (!config.enabled) return null;

  const groups = [
    { title: 'Models & Development', tools: config.aiPlatforms },
    { title: 'Automation', tools: config.automations },
    {
      title: 'Infrastructure',
      tools: config.infrastructure.map((tool) => ({ ...tool, description: tool.role })),
    },
  ];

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

        {groups.map(({ title, tools }) => {
          const entries = tools.filter((tool) => tool.enabled !== false);
          if (!entries.length) return null;
          return (
            <div key={title} className="mt-9 sm:mt-12">
              <h3 className="flex items-center gap-4 font-display text-xl font-bold tracking-wide uppercase sm:text-2xl">
                {title}
                <span className="h-px flex-1 bg-[#D6001C]" aria-hidden="true" />
              </h3>
              <ul className="mt-4 grid gap-x-10 gap-y-3 md:grid-cols-2">
                {entries.map((entry) => <ToolListing key={entry.id} entry={entry} />)}
              </ul>
            </div>
          );
        })}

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
