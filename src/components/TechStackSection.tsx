import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowUpRight, Cog, Infinity as InfinityIcon, Layers, ShieldCheck } from 'lucide-react';
import { TechStackConfig } from '../types/site';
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

/** Renders children as a vendor-site link (new tab) when the entry has a URL. */
const LogoLink: React.FC<{
  url?: string;
  name: string;
  className?: string;
  children: React.ReactNode;
}> = ({ url, name, className, children }) => {
  if (!url) return <div className={className}>{children}</div>;
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      title={`Visit ${name} (opens in new tab)`}
      aria-label={`Visit the ${name} website (opens in new tab)`}
      className={`${className ?? ''} group rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D6001C] dark:focus-visible:ring-[#E60023]`}
    >
      {children}
    </a>
  );
};

/** Hover affordance on linked logos: small crimson arrow appears beside the name. */
const LogoArrow: React.FC = () => (
  <ArrowUpRight
    className="w-3.5 h-3.5 shrink-0 text-[#D6001C] dark:text-[#E60023] opacity-0 transition-opacity group-hover:opacity-100"
    aria-hidden="true"
  />
);

export const TechStackSection: React.FC<TechStackSectionProps> = ({ config }) => {
  const prefersReducedMotion = useReducedMotion();

  if (!config.enabled) return null;

  const visiblePlatforms = config.aiPlatforms.filter((item) => item.enabled !== false);
  const visibleAutomations = config.automations.filter((item) => item.enabled !== false);
  const visibleInfrastructure = config.infrastructure.filter((item) => item.enabled !== false);

  return (
    <section
      id="stack"
      className="scroll-mt-[128px] border-b border-[#DED5C3] dark:border-[#1B1F28] bg-[#F5EFE2] dark:bg-[#080808] text-[#141414] dark:text-[#E8DFC8] transition-colors"
    >
      {/* Top Masthead Strip */}
      <div className="relative overflow-hidden border-b border-[#CFC4AE] dark:border-[#1B1F28] bg-[#EFE6D4] dark:bg-[#0D1117]">
        <div className="relative max-w-[1200px] mx-auto px-4 sm:px-8 py-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 lg:gap-6">
            {/* Brand + Subtitle Strip */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-6">
              <div className="shrink-0">
                <p className="font-sans text-2xl sm:text-[1.85rem] font-extrabold tracking-tight text-[#141414] dark:text-[#E8DFC8] leading-none">
                  Mer<span className="text-[#B81414] dark:text-[#D92B2B]">Q</span>ato Digital
                </p>
                <div className="mt-2 flex items-center gap-2">
                  <span className="h-[3px] w-7 bg-[#9A1414] shrink-0" aria-hidden="true" />
                  <span className="text-[10.5px] font-sans font-semibold tracking-[0.18em] text-[#1F1D19] dark:text-[#C8BEA8] whitespace-nowrap">
                    {config.mastheadSubtitle}
                  </span>
                  <span className="h-px w-8 bg-[#9A1414]/65 shrink-0" aria-hidden="true" />
                </div>
              </div>

              <div
                className="hidden sm:block w-px h-11 bg-[#B8AE98] dark:bg-[#262C38] shrink-0"
                aria-hidden="true"
              />

              <h2 className="font-sans text-xs sm:text-sm font-bold tracking-[0.1em] text-[#141414] dark:text-[#E8DFC8] leading-snug max-w-[270px]">
                {config.sectionTitle}
              </h2>
            </div>

            {/* Skewed Crimson Engine Banner */}
            <div className="flex justify-start lg:justify-end shrink-0">
              <div className="inline-block bg-[#8E1313] px-5 sm:px-7 py-2.5 text-[#F5EFE2] sm:-skew-x-12 shadow-xs">
                <p className="font-sans text-[10px] sm:text-[11px] font-semibold tracking-[0.07em] leading-snug text-center sm:skew-x-12 max-w-[330px]">
                  {config.bannerText}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main 3-Row Stack Body */}
      <div className="max-w-[1200px] mx-auto px-4 sm:px-8 divide-y divide-[#D7CCB6] dark:divide-[#1B1F28]">
        {/* Row 1: ICM (Interpretable Context Methodology) PLATFORMS & DEVELOPMENT */}
        <div className="py-6 flex flex-col xl:flex-row xl:items-center gap-4 xl:gap-5">
          <div className="xl:w-[175px] shrink-0">
            <h3 className="font-sans text-[12px] font-extrabold tracking-wide text-[#141414] dark:text-[#E8DFC8] leading-tight">
              ICM PLATFORMS
              <br />
              &amp; DEVELOPMENT
            </h3>
            <p className="mt-1 text-[10px] font-medium text-[#4A443B] dark:text-[#9E9482] leading-tight">
              (Interpretable Context Methodology)
            </p>
            <div className="mt-2 w-7 h-[3px] bg-[#9A1414]" aria-hidden="true" />
          </div>

          {/* 8 platforms: 2-up on mobile, 4-up from tablet so card sizes stay uniform */}
          <div className="flex-1 grid grid-cols-2 md:grid-cols-4 gap-2.5 items-stretch">
            {visiblePlatforms.map((item, idx) => (
              <motion.div
                key={item.id}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.28, delay: prefersReducedMotion ? 0 : idx * 0.04 }}
                whileHover={prefersReducedMotion ? undefined : { y: -2 }}
                className="h-full rounded-md border border-[#C9BEA8] dark:border-[#222733] bg-[#F8F3E8] dark:bg-[#0D1117] px-3 py-3.5 flex flex-col justify-between text-center transition-colors"
              >
                <div>
                  {/* Uniform logo slot: fixed height, centered, never distorts.
                      Custom uploads keep their transparency and trim to this height. */}
                  <LogoLink url={item.url} name={item.name} className="inline-flex items-center justify-center gap-1.5 min-h-[28px]">
                    {item.customImage ? (
                      <img
                        src={item.customImage}
                        alt={item.name}
                        referrerPolicy="no-referrer"
                        className="h-7 w-auto max-w-[96px] object-contain shrink-0"
                      />
                    ) : (
                      <span className="flex h-7 shrink-0 items-center justify-center text-[#141414] dark:text-[#E8DFC8]">
                        {renderEcosystemLogo(item.logoPreset, 'h-6 w-6', true)}
                      </span>
                    )}
                    <span className="font-sans text-[15px] font-bold tracking-tight text-[#141414] dark:text-[#E8DFC8]">
                      {item.name}
                    </span>
                    {item.url && <LogoArrow />}
                  </LogoLink>

                  <div className="mt-2.5 rounded-full bg-[#8E1313] px-2 py-1 text-[9.5px] font-sans font-semibold tracking-[0.08em] text-[#F5EFE2] whitespace-nowrap overflow-hidden text-ellipsis">
                    {item.subtitle}
                  </div>
                </div>

                <p className="mt-2.5 text-[11.5px] leading-snug text-[#29251F] dark:text-[#B8AE99]">
                  {item.description}
                </p>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Row 2: AUTOMATION & ICM (Interpretable Context Methodology) AGENTS */}
        <div className="py-6 flex flex-col xl:flex-row xl:items-center gap-4 xl:gap-5">
          <div className="xl:w-[175px] shrink-0">
            <h3 className="font-sans text-[12px] font-extrabold tracking-wide text-[#141414] dark:text-[#E8DFC8] leading-tight">
              AUTOMATION
              <br />
              &amp; ICM AGENTS
            </h3>
            <p className="mt-1 text-[10px] font-medium text-[#4A443B] dark:text-[#9E9482] leading-tight">
              (Interpretable Context Methodology)
            </p>
            <div className="mt-2 w-7 h-[3px] bg-[#9A1414]" aria-hidden="true" />
          </div>

          <div className="flex-1 grid grid-cols-1 lg:grid-cols-3 gap-2.5 items-stretch">
            {visibleAutomations.map((item, idx) => (
              <motion.div
                key={item.id}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.28, delay: prefersReducedMotion ? 0 : idx * 0.05 }}
                whileHover={prefersReducedMotion ? undefined : { y: -2 }}
                className="h-full rounded-md border border-[#C9BEA8] dark:border-[#222733] bg-[#F8F3E8] dark:bg-[#0D1117] px-3.5 py-3 grid grid-cols-[44%_1px_1fr] items-center gap-3 transition-colors"
              >
                {/* Left Brand Mark Zone — one uniform slot for every logo */}
                <LogoLink url={item.url} name={item.name} className="flex flex-col items-center justify-center text-center min-h-[72px] w-full">
                  <div className="flex h-14 w-full items-center justify-center px-1 text-[#141414] dark:text-[#E8DFC8]">
                    {item.customImage ? (
                      <img
                        src={item.customImage}
                        alt={item.name}
                        referrerPolicy="no-referrer"
                        className="max-h-14 max-w-full object-contain"
                      />
                    ) : (
                      renderEcosystemLogo(item.logoPreset, 'h-11 w-11', true)
                    )}
                  </div>
                  <span className="mt-1 inline-flex items-center gap-1 font-sans text-[13px] font-extrabold tracking-tight text-[#141414] dark:text-[#E8DFC8]">
                    {item.name}
                    {item.url && <LogoArrow />}
                  </span>
                </LogoLink>

                {/* Hairline Vertical Divider */}
                <div className="h-14 w-px bg-[#C9BEA8] dark:bg-[#232936]" aria-hidden="true" />

                {/* Description */}
                <p className="text-[11.5px] leading-snug text-[#29251F] dark:text-[#B8AE99]">
                  {item.description}
                </p>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Row 3: INFRASTRUCTURE & CORE SYSTEMS */}
        <div className="py-6 flex flex-col xl:flex-row xl:items-center gap-4 xl:gap-5">
          <div className="xl:w-[175px] shrink-0">
            <h3 className="font-sans text-[12px] font-extrabold tracking-wide text-[#141414] dark:text-[#E8DFC8] leading-tight">
              INFRASTRUCTURE
              <br />
              &amp; CORE SYSTEMS
            </h3>
            <div className="mt-2 w-7 h-[3px] bg-[#9A1414]" aria-hidden="true" />
          </div>

          <div className="flex-1 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 items-stretch">
            {visibleInfrastructure.map((item, idx) => (
              <motion.div
                key={item.id}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.25, delay: prefersReducedMotion ? 0 : idx * 0.03 }}
                whileHover={prefersReducedMotion ? undefined : { y: -2 }}
                className="h-full rounded-md border border-[#C9BEA8] dark:border-[#222733] bg-[#F8F3E8] dark:bg-[#0D1117] px-2.5 py-3 flex flex-col items-center justify-between text-center transition-colors"
              >
                <LogoLink url={item.url} name={item.name} className="flex flex-col items-center gap-1 w-full">
                  {/* Uniform logo slot: same height/box on every device */}
                  <div className="flex h-10 w-full items-center justify-center text-[#141414] dark:text-[#E8DFC8]">
                    {item.customImage ? (
                      <img
                        src={item.customImage}
                        alt={item.name}
                        referrerPolicy="no-referrer"
                        className="max-h-10 max-w-full object-contain"
                      />
                    ) : (
                      renderEcosystemLogo(item.logoPreset, 'h-9 w-9', true)
                    )}
                  </div>
                  <span className="inline-flex items-center gap-1 font-sans text-[13px] font-bold tracking-tight text-[#141414] dark:text-[#E8DFC8]">
                    {item.name}
                    {item.url && <LogoArrow />}
                  </span>
                </LogoLink>
                <p className="mt-1.5 text-[9px] font-sans font-semibold tracking-[0.04em] text-[#2F2B24] dark:text-[#9E9482] leading-tight">
                  {item.role}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Crimson Principles Strip — Balanced 2x2 on Mobile/Tablet, 4-Column on Desktop */}
      <div className="bg-[#8E1313] text-[#F5EFE2] border-t border-[#730F0F]">
        <div className="max-w-[1200px] mx-auto grid grid-cols-2 lg:grid-cols-4 gap-px bg-white/15">
          {PRINCIPLES.map((principle) => {
            const Icon = principle.icon;
            return (
              <div
                key={principle.title}
                className="bg-[#8E1313] px-4 py-4 sm:px-5 sm:py-5 flex flex-col sm:flex-row items-start sm:items-center gap-2.5 sm:gap-3.5"
              >
                <Icon className="w-6 h-6 sm:w-7 sm:h-7 shrink-0 text-[#F5EFE2]" strokeWidth={1.75} />
                <div>
                  <h4 className="font-sans text-[11px] sm:text-[13px] font-bold tracking-wide leading-tight">
                    {principle.title}
                  </h4>
                  <p className="mt-1 text-[11px] leading-snug text-[#F5EFE2]/90">
                    {principle.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
