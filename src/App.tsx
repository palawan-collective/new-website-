import React, { useEffect, useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  ArrowUpDown,
  ExternalLink,
  Mail,
  MapPin,
  Menu,
  Moon,
  Rss,
  Search,
  Settings,
  ShieldCheck,
  Sun,
  Terminal,
  X,
} from 'lucide-react';
import { AdminBackoffice } from './components/AdminBackoffice';
import { BrandMark, GoldenArcBackdrop } from './components/BrandMark';
import { EditorialIllustration } from './components/EditorialIllustrations';
import { StoryPage } from './components/StoryPage';
import { storyCovers, storyPath } from './data/storyCovers';
import { SocialPlatformIcon } from './components/SocialIcons';
import { SovereignMotionDiagram } from './components/SovereignMotionDiagram';
import { TechStackSection } from './components/TechStackSection';
import { GallerySection } from './components/GallerySection';
import { ContactModal, RssModal } from './components/UtilitiesModal';
import { WorldClockBar } from './components/WorldClockBar';
import { CATEGORY_LABELS, DEFAULT_SITE_CONFIG } from './data/defaultSite';
import { AiPlatformEntry, SiteConfig, StoryCategory } from './types/site';

const SITE_CONFIG_STORAGE_KEY = 'merqato_site_config_v4';
const LEGACY_V3_STORAGE_KEY = 'merqato_site_config_v3';
const LEGACY_V2_STORAGE_KEY = 'merqato_site_config_v2';
const THEME_STORAGE_KEY = 'merqato_theme_mode_v1';
/** Default platform ids added after the v2 config format; merged in once on v2 -> v3 migration. */
const NEW_PLATFORM_IDS = ['ai-medgemma', 'ai-inkling', 'ai-mistral'];
/** Vendor website URLs by tech-stack entry id, backfilled once on v3 -> v4 migration. */
const DEFAULT_URL_BY_ID = new Map<string, string>(
  [
    ...DEFAULT_SITE_CONFIG.techStack.aiPlatforms,
    ...DEFAULT_SITE_CONFIG.techStack.automations,
    ...DEFAULT_SITE_CONFIG.techStack.infrastructure,
  ]
    .filter((entry) => entry.url)
    .map((entry) => [entry.id, entry.url as string]),
);

function replaceLegacyAiTerm(value: string): string {
  return value.replace(/\bAI\b/g, 'ICM (Interpretable Context Methodology)');
}

function loadInitialConfig(): SiteConfig {
  try {
    const rawCurrent = localStorage.getItem(SITE_CONFIG_STORAGE_KEY);
    const rawV3 = rawCurrent ? null : localStorage.getItem(LEGACY_V3_STORAGE_KEY);
    const rawV2 = !rawCurrent && !rawV3 ? localStorage.getItem(LEGACY_V2_STORAGE_KEY) : null;
    const raw = rawCurrent ?? rawV3 ?? rawV2;
    const isPreV4 = !rawCurrent;
    const isV2 = !!rawV2;
    if (!raw) return DEFAULT_SITE_CONFIG;
    const parsed = JSON.parse(raw) as Partial<SiteConfig>;
    const rawStack = { ...DEFAULT_SITE_CONFIG.techStack, ...parsed.techStack };
    const migratedPlatforms: AiPlatformEntry[] = rawStack.aiPlatforms.map((item) => ({
      ...item,
      subtitle: item.subtitle.replace(/\bAI\b/g, 'ICM'),
      description: replaceLegacyAiTerm(item.description),
      enabled: item.enabled ?? true,
      url: item.url ?? DEFAULT_URL_BY_ID.get(item.id),
    }));
    // One-time v2 -> v3 migration: add newly-shipped default platforms the
    // saved v2 config predates (later deletions in v3 are respected).
    if (isV2) {
      const presentIds = new Set(migratedPlatforms.map((item) => item.id));
      for (const def of DEFAULT_SITE_CONFIG.techStack.aiPlatforms) {
        if (NEW_PLATFORM_IDS.includes(def.id) && !presentIds.has(def.id)) {
          migratedPlatforms.push({ ...def, enabled: def.enabled ?? true });
        }
      }
    }
    const migratedStack = {
      ...rawStack,
      bannerText: replaceLegacyAiTerm(rawStack.bannerText),
      aiPlatforms: migratedPlatforms,
      automations: rawStack.automations.map((item) => ({
        ...item,
        description: replaceLegacyAiTerm(item.description),
        enabled: item.enabled ?? true,
        url: item.url ?? DEFAULT_URL_BY_ID.get(item.id),
      })),
      infrastructure: rawStack.infrastructure.map((item) => ({
        ...item,
        role: replaceLegacyAiTerm(item.role),
        enabled: item.enabled ?? true,
        url: item.url ?? DEFAULT_URL_BY_ID.get(item.id),
        // One-time v3 -> v4 fix: drop the opaque white-background PostgreSQL
        // upload from saved configs so the transparent preset mark shows.
        customImage:
          isPreV4 && item.id === 'infra-postgres' ? undefined : item.customImage,
      })),
    };
    const legacyTitleSet = new Set([
      'SEC, BIR, and the unglamorous mechanics of real execution',
      'Inside the ECC: coastal environmental compliance on Palawan',
      'Permits start with people: working with LGUs and local communities',
    ]);
    const defaultById = new Map(DEFAULT_SITE_CONFIG.stories.map((s) => [s.id, s]));
    const migratedStories = Array.isArray(parsed.stories)
      ? parsed.stories.map((story) =>
          legacyTitleSet.has(story.title) && defaultById.has(story.id)
            ? defaultById.get(story.id)!
            : story
        )
      : DEFAULT_SITE_CONFIG.stories;
    // One-time v3 -> v4 migration: Gallery nav link after Dispatch, and
    // 12-hour clocks (owner request; later admin edits in v4 are respected).
    const migratedNavLinks = [...(parsed.header?.navLinks ?? DEFAULT_SITE_CONFIG.header.navLinks)];
    if (isPreV4 && !migratedNavLinks.some((link) => link.id === 'nav-gallery')) {
      const galleryLink = DEFAULT_SITE_CONFIG.header.navLinks.find((l) => l.id === 'nav-gallery');
      if (galleryLink) {
        const dispatchIdx = migratedNavLinks.findIndex((l) => l.id === 'nav-dispatch');
        if (dispatchIdx >= 0) migratedNavLinks.splice(dispatchIdx + 1, 0, galleryLink);
        else migratedNavLinks.push(galleryLink);
      }
    }
    const migratedClock = {
      ...DEFAULT_SITE_CONFIG.clock,
      ...parsed.clock,
      hour12: isPreV4 ? true : (parsed.clock?.hour12 ?? DEFAULT_SITE_CONFIG.clock.hour12),
    };
    return {
      header: { ...DEFAULT_SITE_CONFIG.header, ...parsed.header, navLinks: migratedNavLinks },
      clock: migratedClock,
      timeline: { ...DEFAULT_SITE_CONFIG.timeline, ...parsed.timeline },
      techStack: migratedStack,
      gallery: {
        ...DEFAULT_SITE_CONFIG.gallery,
        ...parsed.gallery,
        images: Array.isArray(parsed.gallery?.images) ? parsed.gallery.images : [],
      },
      footer: { ...DEFAULT_SITE_CONFIG.footer, ...parsed.footer },
      stories: migratedStories,
    };
  } catch {
    return DEFAULT_SITE_CONFIG;
  }
}

function loadInitialTheme(): 'dark' | 'light' {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    return saved === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

export default function App() {
  const [siteConfig, setSiteConfig] = useState<SiteConfig>(loadInitialConfig);
  const [theme, setTheme] = useState<'dark' | 'light'>(loadInitialTheme);
  const [activeCategory, setActiveCategory] = useState<StoryCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [rssOpen, setRssOpen] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const isDark = theme === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(SITE_CONFIG_STORAGE_KEY, JSON.stringify(siteConfig));
    } catch {
      // Ignore storage quota errors
    }
  }, [siteConfig]);

  const sortedStories = useMemo(() => {
    return [...siteConfig.stories].sort((a, b) => {
      const diff = new Date(b.isoDate).getTime() - new Date(a.isoDate).getTime();
      return sortOrder === 'newest' ? diff : -diff;
    });
  }, [siteConfig.stories, sortOrder]);

  const filteredStories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sortedStories.filter((story) => {
      const matchesCat = activeCategory === 'all' || story.category === activeCategory;
      if (!matchesCat) return false;
      if (!q) return true;
      return (
        story.title.toLowerCase().includes(q) ||
        story.summary.toLowerCase().includes(q) ||
        story.location.toLowerCase().includes(q) ||
        story.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [sortedStories, activeCategory, searchQuery]);

  const visibleSocials = siteConfig.footer.socials.filter((s) => s.enabled && s.url.trim());
  const isDark = theme === 'dark';
  const prefersReducedMotion = useReducedMotion();

  const storySegment = window.location.pathname.match(/^\/stories\/([^/]+)\/?$/)?.[1];
  if (storySegment) {
    const stories = [...siteConfig.stories].sort((a, b) => b.isoDate.localeCompare(a.isoDate));
    const index = stories.findIndex((story) => encodeURIComponent(story.id) === storySegment);
    if (index < 0) {
      return (
        <main className="max-w-3xl mx-auto p-8">
          <h1 className="font-display text-4xl mb-4">Story not found</h1>
          <a className="underline" href="/#timeline">Back to Field Notes</a>
        </main>
      );
    }
    return (
      <StoryPage
        story={stories[index]}
        defaultPaperMode={!isDark}
        newerStory={stories[index - 1]}
        olderStory={stories[index + 1]}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#F5F0E6] text-[#161513] dark:bg-[#080808] dark:text-[#E8DFC8] flex flex-col transition-colors duration-200">
      {/* Header: Unified 3-Zone Navigation + Theme Toggle + Mobile Drawer + Uniform World Digital Clock Bar */}
      <header className="relative z-30 border-b border-[#DED5C3] dark:border-[#1D212B] bg-[#F5F0E6] dark:bg-[#080808] transition-colors">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Single-line brand mark + wordmark */}
          <a
            href="#top"
            className="inline-flex items-center gap-2.5 sm:gap-3 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8A6820] dark:focus-visible:ring-[#C4A35A] rounded-sm"
          >
            <BrandMark className="w-7 h-4 sm:w-8 sm:h-5" />
            <span className="font-sans text-base sm:text-lg font-medium tracking-tight text-[#161513] dark:text-[#E8DFC8]">
              {siteConfig.header.brandMain}
              <span className="text-[#D6001C]">{siteConfig.header.brandAccent}</span>
            </span>
          </a>

          {/* Zone 2: Editable single-line navigation links */}
          <nav className="hidden md:flex items-center gap-5 lg:gap-7 text-sm text-[#5A5347] dark:text-[#B8AE99]">
            {siteConfig.header.navLinks.map((link) => (
              <a
                key={link.id}
                href={link.href}
                className="hover:text-[#161513] dark:hover:text-[#E8DFC8] transition-colors whitespace-nowrap shrink-0"
              >
                {link.label}
              </a>
            ))}
          </nav>

          {/* Zone 3: Theme Toggle + Primary CTA (+ mobile menu button on < md) */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
              className="inline-flex items-center justify-center w-9 h-9 rounded-md border border-[#D4CBB8] dark:border-[#222733] bg-[#ECE4D4] dark:bg-[#0D1117] text-[#161513] dark:text-[#C4A35A] hover:border-[#8A6820] dark:hover:border-[#C4A35A] transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C4A35A]"
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => setContactOpen(true)}
              className="px-3.5 sm:px-4 py-2 text-xs font-medium rounded-md bg-[#161513] text-[#F5F0E6] dark:bg-[#C4A35A] dark:text-[#080808] hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C4A35A]"
            >
              {siteConfig.header.ctaLabel}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="md:hidden inline-flex items-center justify-center w-9 h-9 rounded-md border border-[#D4CBB8] dark:border-[#222733] bg-[#ECE4D4] dark:bg-[#0D1117] text-[#161513] dark:text-[#E8DFC8] hover:border-[#8A6820] dark:hover:border-[#C4A35A] transition-colors cursor-pointer"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <nav
            className="md:hidden border-t border-[#DED5C3] dark:border-[#181C24] bg-[#ECE4D4] dark:bg-[#0A0D12] px-4 py-3 space-y-1"
            aria-label="Mobile navigation"
          >
            {siteConfig.header.navLinks.map((link) => (
              <a
                key={link.id}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="block py-2 px-2 text-sm text-[#2C2924] dark:text-[#CFC6B2] hover:text-[#161513] dark:hover:text-[#E8DFC8] rounded-md"
              >
                {link.label}
              </a>
            ))}
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setAdminOpen(true);
              }}
              className="w-full text-left py-2 px-2 text-sm text-[#8A6820] dark:text-[#C4A35A] hover:underline rounded-md cursor-pointer"
            >
              Admin Backoffice
            </button>
          </nav>
        )}

        <WorldClockBar config={siteConfig.clock} />
      </header>

      <main id="top" className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b border-[#DED5C3] dark:border-[#1B1F28]">
          <GoldenArcBackdrop />
          <div className="relative max-w-[1200px] mx-auto px-5 sm:px-8 pt-8 sm:pt-12 lg:pt-14 pb-10 sm:pb-12">
            {/* Editorial masthead — essay issue mark, per brand references */}
            <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 pb-4 sm:pb-5 mb-8 sm:mb-10 border-b border-[#161513]/70 dark:border-[#E8DFC8]/40">
              <p className="font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.22em] text-[#161513] dark:text-[#E8DFC8]">
                N° 01 — Field Notes
              </p>
              <p className="font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.22em] text-[#6D6456] dark:text-[#8F8674]">
                Palawan · Vietnam
                <span className="hidden sm:inline"> — 9.8349° N, 118.7384° E</span>
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
              {/* Left Column: Poster headline, short proof, CTAs */}
              <div className="lg:col-span-7 flex flex-col justify-between">
                <div>
                  <p className="font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.22em] text-[#8A6820] dark:text-[#C4A35A] mb-4 sm:mb-5">
                    Palawan Island · Open-Source Infrastructure
                  </p>

                  <h1 className="font-display font-semibold text-[clamp(2.9rem,11vw,3.6rem)] sm:text-[3.9rem] lg:text-[4.4rem] leading-[0.98] tracking-[-0.01em] text-[#161513] dark:text-[#E8DFC8]">
                    <span className="block">Built off-grid</span>
                    <span className="block">in Palawan.</span>
                    <span className="block not-italic text-[#D6001C] dark:text-[#E60023]">Now securing</span>
                    <span className="block not-italic text-[#D6001C] dark:text-[#E60023]">our own data.</span>
                  </h1>

                  <p className="mt-5 sm:mt-6 text-base sm:text-[17px] leading-[1.6] text-[#3B362F] dark:text-[#C8BEA8] max-w-[52ch]">
                    Off-grid solar resorts built from bare land in Palawan — ECC, LGU, SEC and
                    BIR handled end-to-end. Now open-source data security and private models,
                    Palawan to Vietnam.
                  </p>
                </div>

                <div className="mt-7 sm:mt-8 flex flex-wrap items-center gap-3 sm:gap-4">
                  <a
                    href="#timeline"
                    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium bg-[#161513] text-[#F5F0E6] dark:bg-[#C4A35A] dark:text-[#080808] hover:opacity-90 transition-opacity whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D6001C] dark:focus-visible:ring-[#C4A35A]"
                  >
                    <span>Read the Timeline</span>
                    <ArrowRight className="w-4 h-4" />
                  </a>
                  {sortedStories[0] && (
                    <a
                      href={storyPath(sortedStories[0].id)}
                      className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium border border-[#CBBFA8] dark:border-[#C4A35A]/45 text-[#161513] dark:text-[#E8DFC8] hover:border-[#161513] dark:hover:border-[#C4A35A] bg-[#ECE4D4]/60 dark:bg-transparent dark:hover:bg-[#0D1117] transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D6001C] dark:focus-visible:ring-[#C4A35A]"
                    >
                      <span>Latest: {sortedStories[0].issueNumber}</span>
                    </a>
                  )}
                </div>
              </div>

              {/* Right Column: Engraved editorial plate */}
              <div className="lg:col-span-5 flex">
                <figure className="w-full border border-[#161513]/70 dark:border-[#E8DFC8]/30 bg-[#ECE4D4] dark:bg-[#0D1117] p-5 sm:p-7 flex flex-col">
                  <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#D4CBB8] dark:border-[#1E232E]">
                    <span className="font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.18em] text-[#161513] dark:text-[#E8DFC8]">
                      Plate N° 01
                    </span>
                    <span className="font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.18em] text-[#6D6456] dark:text-[#8F8674] tabular-nums">
                      Field Arc · 2023 – Present
                    </span>
                  </div>

                  <div className="mt-5">
                    <EditorialIllustration
                      kind="fingerprint-security"
                      paperMode={!isDark}
                      className="w-full h-auto"
                    />
                  </div>

                  <figcaption className="mt-5 pt-4 border-t border-[#D4CBB8] dark:border-[#1E232E] flex flex-col flex-1">
                    <div>
                      <p className="font-display text-xl font-semibold text-[#161513] dark:text-[#E8DFC8] leading-tight">
                        Sovereign data, by hand.
                      </p>
                      <p className="mt-1 text-sm leading-snug text-[#5A5347] dark:text-[#9E9482]">
                        Your records, your fingerprint — no proprietary keys, no black box.
                      </p>
                    </div>

                    <div className="mt-5 grid grid-cols-1 gap-3.5">
                      <div>
                        <p className="text-[10px] font-mono uppercase tracking-[0.12em] text-[#6D6456] dark:text-[#8F8674]">
                          Platform Built
                        </p>
                        <p className="mt-0.5 text-sm font-medium text-[#161513] dark:text-[#E8DFC8] leading-snug">
                          Automations for Businesses · Implementing ICM (Interpretable Context Methodology)
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] font-mono uppercase tracking-[0.12em] text-[#6D6456] dark:text-[#8F8674]">
                          Current Focus
                        </p>
                        <p className="mt-0.5 text-sm font-medium text-[#D6001C] dark:text-[#E60023] leading-snug">
                          Data Security &amp; Local Models
                        </p>
                      </div>
                    </div>

                    <p className="mt-auto pt-5 text-xs leading-relaxed text-[#5A5347] dark:text-[#9E9482]">
                      Zero proprietary Google or Gemini API keys. Open-source workflows built to run
                      on real terrain—from coastal solar rooms to laptops in Vietnam and Palawan.
                    </p>
                  </figcaption>
                </figure>
              </div>
            </div>

            {/* ICM diagram — demoted from hero centerpiece to a strip below the grid */}
            <div className="mt-10 sm:mt-12 mx-auto w-full max-w-[480px]">
              <p className="flex items-baseline justify-between gap-4 pb-2.5 font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.18em] text-[#161513] dark:text-[#E8DFC8]">
                <span>How ICM works</span>
                <span className="text-[#6D6456] dark:text-[#8F8674]">Context → ICM → Automate</span>
              </p>
              <SovereignMotionDiagram />
            </div>

            {/* Full-Width 4-Column Proof Strip — 2x2 Grid on Mobile/Tablet, 4-Column on Desktop */}
            <div className="mt-8 sm:mt-10 grid grid-cols-2 lg:grid-cols-4 gap-px bg-[#D4CBB8] dark:bg-[#1E232E] border border-[#D4CBB8] dark:border-[#1E232E] overflow-hidden">
              <div className="bg-[#ECE4D4] dark:bg-[#0D1117] px-4 py-4 sm:px-5">
                <p className="text-[11px] sm:text-xs text-[#5A5347] dark:text-[#9E9482]">
                  Energy &amp; Resorts
                </p>
                <p className="mt-1 font-display text-lg sm:text-xl font-semibold text-[#161513] dark:text-[#E8DFC8] leading-tight">
                  Off-Grid Solar PV
                </p>
                <p className="mt-1 text-[11px] sm:text-xs text-[#4A443B] dark:text-[#B8AE99] leading-snug">
                  Autonomous coastal microgrids on Palawan
                </p>
              </div>
              <div className="bg-[#ECE4D4] dark:bg-[#0D1117] px-4 py-4 sm:px-5">
                <p className="text-[11px] sm:text-xs text-[#5A5347] dark:text-[#9E9482]">
                  Permits &amp; Governance
                </p>
                <p className="mt-1 font-display text-lg sm:text-xl font-semibold text-[#161513] dark:text-[#E8DFC8] leading-tight">
                  Environmental &amp; Tax
                </p>
                <p className="mt-1 text-[11px] sm:text-xs text-[#4A443B] dark:text-[#B8AE99] leading-snug">
                  Environmental (ECC), municipal (LGU), corporate (SEC) &amp; tax (BIR)
                </p>
              </div>
              <div className="bg-[#ECE4D4] dark:bg-[#0D1117] px-4 py-4 sm:px-5">
                <p className="text-[11px] sm:text-xs text-[#5A5347] dark:text-[#9E9482]">
                  Automation Systems
                </p>
                <p className="mt-1 font-display text-lg sm:text-xl font-semibold text-[#161513] dark:text-[#E8DFC8] leading-tight">
                  merQato.digital
                </p>
                <p className="mt-1 text-[11px] sm:text-xs text-[#4A443B] dark:text-[#B8AE99] leading-snug">
                  Business automations · ICM methodology
                </p>
              </div>
              <div className="bg-[#ECE4D4] dark:bg-[#0D1117] px-4 py-4 sm:px-5">
                <p className="text-[11px] sm:text-xs text-[#5A5347] dark:text-[#9E9482]">
                  Present R&amp;D
                </p>
                <p className="mt-1 font-display text-lg sm:text-xl font-semibold text-[#D6001C] dark:text-[#E60023] leading-tight">
                  Own Data &amp; Models
                </p>
                <p className="mt-1 text-[11px] sm:text-xs text-[#4A443B] dark:text-[#B8AE99] leading-snug">
                  Open-source · Palawan &amp; Vietnam
                </p>
              </div>
            </div>

            {/* Full introduction — preserved below the fold as reading content */}
            <div className="mt-10 sm:mt-12 pt-8 sm:pt-10 border-t border-[#DED5C3] dark:border-[#1B1F28] max-w-[68ch]">
              <p className="font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.22em] text-[#8A6820] dark:text-[#C4A35A]">
                Introduction
              </p>
              <p className="mt-4 text-base sm:text-[17px] leading-[1.75] text-[#3B362F] dark:text-[#C8BEA8]">
                I’ve built off-grid solar resorts on Palawan Island from bare land—handling
                environmental clearances (ECC), municipal &amp; village permitting (LGU),
                corporate structuring (SEC), national tax compliance (BIR), and business
                automations through{' '}
                <span className="text-[#161513] dark:text-[#E8DFC8] font-medium">
                  merQato.digital
                </span>{' '}
                implementing ICM (Interpretable Context Methodology). Now I work from a laptop
                between Palawan and Vietnam on open-source data security and our own private
                models.
              </p>
            </div>
          </div>
        </section>

        {/* Core Feature: Forgejo-Inspired Chronological Stories & Essays Timeline */}
        <section id="timeline" className="scroll-mt-[128px] max-w-[1200px] mx-auto px-5 sm:px-8 py-16 sm:py-20">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#D4CBB8] dark:border-[#C4A35A]/25">
            <div>
              <p className="text-xs text-[#5A5347] dark:text-[#9E9482] mb-1.5">
                {siteConfig.timeline.kicker} · {filteredStories.length} published{' '}
                {filteredStories.length === 1 ? 'story' : 'stories'}
              </p>
              <div className="flex items-center gap-3.5">
                <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#161513] dark:text-[#E8DFC8]">
                  {siteConfig.timeline.heading}
                </h2>
                <button
                  type="button"
                  onClick={() => setRssOpen(true)}
                  className="inline-flex items-center justify-center w-9 h-9 rounded-md border border-[#CBBFA8] dark:border-[#262B36] bg-[#ECE4D4] dark:bg-[#0D1117] text-[#8A6820] dark:text-[#C4A35A] hover:border-[#161513] dark:hover:border-[#C4A35A] transition-colors cursor-pointer shrink-0"
                  title="Open RSS 2.0 XML Feed"
                  aria-label="Open RSS Feed"
                >
                  <Rss className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() =>
                  setSortOrder((prev) => (prev === 'newest' ? 'oldest' : 'newest'))
                }
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border border-[#CBBFA8] dark:border-[#262B36] bg-[#ECE4D4] dark:bg-[#0D1117] text-[#2C2924] dark:text-[#CFC6B2] hover:border-[#161513] dark:hover:border-[#C4A35A]/60 transition-colors cursor-pointer whitespace-nowrap"
              >
                <ArrowUpDown className="w-3.5 h-3.5 text-[#8A6820] dark:text-[#C4A35A]" />
                <span>{sortOrder === 'newest' ? 'Newest First' : 'Origin First'}</span>
              </button>

              <button
                type="button"
                onClick={() => setAdminOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border border-[#8A6820]/50 dark:border-[#C4A35A]/45 bg-[#ECE4D4] dark:bg-[#0D1117] text-[#161513] dark:text-[#E8DFC8] hover:border-[#161513] dark:hover:border-[#C4A35A] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Settings className="w-3.5 h-3.5 text-[#8A6820] dark:text-[#C4A35A]" />
                <span>Admin Backoffice</span>
              </button>
            </div>
          </div>

          {/* Interactive Filter Tabs + Search Bar — Single-Row Sliding Tabs on All Viewports */}
          <div className="mt-6 flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
            <div
              className="flex items-center gap-1 overflow-x-auto no-scrollbar p-1 rounded-lg bg-[#ECE4D4] dark:bg-[#0D1117] border border-[#D4CBB8] dark:border-[#1E232E] max-w-full"
              role="tablist"
              aria-label="Filter stories by discipline"
            >
              {(Object.keys(CATEGORY_LABELS) as (StoryCategory | 'all')[]).map((key) => {
                const active = activeCategory === key;
                return (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveCategory(key)}
                    className={`relative px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      active
                        ? 'text-[#F5F0E6] dark:text-[#080808]'
                        : 'text-[#4A443B] dark:text-[#B8AE99] hover:text-[#161513] dark:hover:text-[#E8DFC8]'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="timeline-cat-pill"
                        transition={{ type: 'spring', stiffness: 450, damping: 36 }}
                        className="absolute inset-0 rounded-md bg-[#161513] dark:bg-[#C4A35A]"
                      />
                    )}
                    <span className="relative z-10">{CATEGORY_LABELS[key]}</span>
                  </button>
                );
              })}
            </div>

            <div className="relative w-full lg:w-72 shrink-0">
              <Search className="w-3.5 h-3.5 text-[#6D6456] dark:text-[#8F8674] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search solar, permits, tax, security..."
                aria-label="Search timeline stories"
                className="w-full rounded-md border border-[#CBBFA8] dark:border-[#222733] bg-[#ECE4D4] dark:bg-[#0D1117] pl-9 pr-3 py-2 text-xs text-[#161513] dark:text-[#E8DFC8] placeholder:text-[#6D6456] dark:placeholder:text-[#7D7565] focus:outline-none focus:border-[#8A6820] dark:focus:border-[#C4A35A]"
              />
            </div>
          </div>

          {/* Forgejo-style Vertical Spine Timeline — Unified Motion Spine on Mobile, Tablet & Desktop */}
          <div className="mt-10 sm:mt-12">
            {filteredStories.length === 0 ? (
              <div className="rounded-xl border border-[#D4CBB8] dark:border-[#222733] bg-[#ECE4D4] dark:bg-[#0D1117] p-10 text-center">
                <p className="font-display text-2xl text-[#161513] dark:text-[#E8DFC8]">
                  No stories match that filter.
                </p>
                <p className="mt-2 text-sm text-[#5A5347] dark:text-[#A89E8A]">
                  Clear the search query, switch back to All Stories, or add a new story in Admin
                  Backoffice.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setActiveCategory('all');
                    setSearchQuery('');
                  }}
                  className="mt-5 px-4 py-2 text-xs font-medium rounded-md bg-[#161513] text-[#F5F0E6] dark:bg-[#C4A35A] dark:text-[#080808] cursor-pointer"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <ol className="relative">
                {filteredStories.map((story, idx) => {
                  const isLast = idx === filteredStories.length - 1;
                  const isNow = story.era === 'Now';

                  return (
                    <motion.li
                      key={story.id}
                      id={`story-${story.id}`}
                      initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.12 }}
                      transition={{ duration: 0.35, ease: 'easeOut' }}
                      className="group relative pl-8 md:pl-0 flex flex-col md:flex-row gap-2 md:gap-0 pb-10 md:pb-11 last:pb-0"
                    >
                      {/* Mobile & Tablet Left Vertical Spine + Animated Node */}
                      <div
                        className="md:hidden absolute left-0 top-0 bottom-0 w-5 flex flex-col items-center"
                        aria-hidden="true"
                      >
                        {!isLast && (
                          <div className="absolute top-3 bottom-0 w-px bg-[#CFC5B2] dark:bg-[#2A2F3B]" />
                        )}
                        <motion.span
                          initial={prefersReducedMotion ? false : { scale: 0.6, opacity: 0 }}
                          whileInView={{ scale: 1, opacity: 1 }}
                          viewport={{ once: true, amount: 0.2 }}
                          transition={{ duration: 0.25 }}
                          className={`relative z-10 mt-1.5 w-3 h-3 rounded-full border-2 bg-[#F5F0E6] dark:bg-[#080808] transition-colors ${
                            isNow
                              ? 'border-[#D6001C] group-hover:bg-[#D6001C] shadow-[0_0_0_3px_rgba(214,0,28,0.12)]'
                              : 'border-[#8A6820] dark:border-[#C4A35A] group-hover:bg-[#8A6820] dark:group-hover:bg-[#C4A35A]'
                          }`}
                        />
                      </div>

                      {/* Desktop Left Column / Mobile Top Metadata Row: Date + Tags */}
                      <div className="md:w-48 shrink-0 md:text-right md:pr-8 pt-0.5">
                        <time
                          dateTime={story.isoDate}
                          className="block text-sm font-medium text-[#161513] dark:text-[#E8DFC8] tabular-nums"
                        >
                          {story.dateLabel}
                        </time>
                        <div className="mt-0.5 md:mt-1 text-xs text-[#5A5347] dark:text-[#9E9482] font-mono">
                          {story.tags.join(' · ')}
                        </div>
                      </div>

                      {/* Desktop Center Spine & Animated Hollow Node */}
                      <div
                        className="hidden md:flex flex-col items-center relative w-8 shrink-0"
                        aria-hidden="true"
                      >
                        {!isLast && (
                          <div className="absolute top-3 bottom-0 w-px bg-[#CFC5B2] dark:bg-[#2A2F3B]" />
                        )}
                        <motion.span
                          initial={prefersReducedMotion ? false : { scale: 0.6, opacity: 0 }}
                          whileInView={{ scale: 1, opacity: 1 }}
                          viewport={{ once: true, amount: 0.2 }}
                          transition={{ duration: 0.25 }}
                          className={`relative z-10 mt-1.5 w-3 h-3 rounded-full border-2 bg-[#F5F0E6] dark:bg-[#080808] transition-colors ${
                            isNow
                              ? 'border-[#D6001C] group-hover:bg-[#D6001C] shadow-[0_0_0_3px_rgba(214,0,28,0.12)]'
                              : 'border-[#8A6820] dark:border-[#C4A35A] group-hover:bg-[#8A6820] dark:group-hover:bg-[#C4A35A]'
                          }`}
                        />
                      </div>

                      {/* Right Column: Headline + Summary + Read more */}
                      <div className="flex-1 md:pl-7 pb-6 border-b border-[#DED5C3] dark:border-[#161922] md:border-b-0">
                        <div className="mb-1.5">
                          <span className="text-xs font-mono text-[#5A5347] dark:text-[#9E9482]">
                            {story.issueNumber} · {story.location} · {story.readTime}
                          </span>
                        </div>

                        {storyCovers[story.id] && (
                          <a href={storyPath(story.id)} aria-label={story.title} className="block mb-4 focus-visible:outline-2 focus-visible:outline-[#D6001C]">
                            <img
                              {...storyCovers[story.id]}
                              loading="lazy"
                              className="w-full h-44 sm:h-56 object-cover bg-[#F5F0E6]"
                            />
                          </a>
                        )}

                        <h3 className="font-display text-2xl sm:text-[1.75rem] font-semibold leading-snug">
                          <a
                            href={storyPath(story.id)}
                            className="text-left text-[#161513] dark:text-[#C4A35A] underline decoration-[#D6001C]/45 dark:decoration-[#C4A35A]/40 underline-offset-4 group-hover:text-[#D6001C] dark:group-hover:text-[#E8DFC8] group-hover:decoration-[#D6001C] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C4A35A] rounded-xs"
                          >
                            {story.title}
                          </a>
                        </h3>

                        <p className="mt-2.5 text-[15px] leading-relaxed text-[#3B362F] dark:text-[#CFC6B2] max-w-[66ch]">
                          {story.summary}
                        </p>

                        <div className="mt-3.5">
                          <a
                            href={storyPath(story.id)}
                            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#D6001C] hover:text-[#161513] dark:hover:text-[#E8DFC8] transition-colors cursor-pointer"
                          >
                            <span>Read more</span>
                            <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                          </a>
                        </div>
                      </div>
                    </motion.li>
                  );
                })}
              </ol>
            )}
          </div>
        </section>

        {/* Section 3: Proof & Domain Experience Pillars */}
        <section
          id="pillars"
          className="scroll-mt-[128px] border-y border-[#DED5C3] dark:border-[#1B1F28] bg-[#ECE4D4] dark:bg-[#0D1117] transition-colors"
        >
          <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-16 sm:py-20">
            <div className="max-w-2xl mb-12">
              <p className="text-xs text-[#8A6820] dark:text-[#C4A35A] font-medium mb-2">
                Field Proof Over Theory
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#161513] dark:text-[#E8DFC8] [text-wrap:balance]">
                What I’ve built on the ground—and what I’m building on the screen.
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-10">
              <div className="pt-5 border-t border-[#CBBFA8] dark:border-[#262B36]">
                <div className="flex items-center gap-2.5 text-[#8A6820] dark:text-[#C4A35A] mb-3">
                  <Sun className="w-4 h-4" />
                  <span className="text-xs font-mono">01. Physical Infrastructure</span>
                </div>
                <h3 className="font-display text-2xl font-semibold text-[#161513] dark:text-[#E8DFC8]">
                  Off-Grid Solar Resorts
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[#3B362F] dark:text-[#B8AE99]">
                  Designed and built coastal hospitality properties on Palawan Island running on
                  autonomous solar PV arrays, LFP battery banks, rainwater catchments, and quiet
                  island engineering far beyond utility lines.
                </p>
              </div>

              <div className="pt-5 border-t border-[#CBBFA8] dark:border-[#262B36]">
                <div className="flex items-center gap-2.5 text-[#8A6820] dark:text-[#C4A35A] mb-3">
                  <MapPin className="w-4 h-4" />
                  <span className="text-xs font-mono">02. Compliance &amp; Community</span>
                </div>
                <h3 className="font-display text-2xl font-semibold text-[#161513] dark:text-[#E8DFC8]">
                  Permits, Environmental &amp; Tax Execution
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[#3B362F] dark:text-[#B8AE99]">
                  End-to-end Philippine regulatory mastery: Environmental Compliance Certificates (ECC—national
                  coastal impact clearance), municipal Local Government Unit (LGU) zoning and building
                  permits, Securities &amp; Exchange Commission (SEC) incorporation, and Bureau of Internal
                  Revenue (BIR) tax &amp; invoicing systems.
                </p>
              </div>

              <div id="sovereign" className="pt-5 border-t border-[#D6001C]/70">
                <div className="flex items-center gap-2.5 text-[#D6001C] mb-3">
                  <ShieldCheck className="w-4 h-4" />
                  <span className="text-xs font-mono">03. Sovereign Digital Stack</span>
                </div>
                <h3 className="font-display text-2xl font-semibold text-[#161513] dark:text-[#E8DFC8]">
                  Data Security &amp; Own Models
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[#3B362F] dark:text-[#B8AE99]">
                  Operating merQato.digital while advancing into open-source data security,
                  self-hosted Git pipelines, encrypted business datasets, and private local models—with
                  zero Google or Gemini API keys.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Technology Stack & Platform Ecosystem */}
        <TechStackSection config={siteConfig.techStack} />

        {/* Section 4: Open-Source Ethos & Current Coordinates Dispatch */}
        <section id="dispatch" className="scroll-mt-[128px] max-w-[1200px] mx-auto px-5 sm:px-8 py-16 sm:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 text-xs text-[#8A6820] dark:text-[#C4A35A] font-mono mb-3">
                <Terminal className="w-3.5 h-3.5" />
                <span>Open-Source Ethos · Zero Vendor Lock-In</span>
              </div>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#161513] dark:text-[#E8DFC8] [text-wrap:balance]">
                Mostly on Palawan Island. Often in Vietnam. Always building in the open.
              </h2>
              <p className="mt-4 text-[15px] leading-relaxed text-[#3B362F] dark:text-[#C8BEA8] max-w-[62ch]">
                This landing page and story timeline run purely on static, inspectable code with
                zero proprietary ICM (Interpretable Context Methodology) keys, zero ad trackers, and
                full Markdown/RSS portability. If you are building off-grid hospitality, navigating
                Palawan compliance, or hardening your own data stack, let’s compare notes.
              </p>
            </div>

            <div className="lg:col-span-5 flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-3">
              <button
                type="button"
                onClick={() => setContactOpen(true)}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-medium rounded-md bg-[#161513] text-[#F5F0E6] dark:bg-[#C4A35A] dark:text-[#080808] hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap"
              >
                <span>Write to {siteConfig.header.contactEmail}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setRssOpen(true)}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-medium rounded-md border border-[#CBBFA8] dark:border-[#262B36] bg-[#ECE4D4] dark:bg-[#0D1117] text-[#161513] dark:text-[#E8DFC8] hover:border-[#161513] dark:hover:border-[#C4A35A]/60 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Rss className="w-4 h-4 text-[#8A6820] dark:text-[#C4A35A]" />
                <span>Inspect &amp; Download RSS Feed</span>
              </button>
            </div>
          </div>
        </section>

        <GallerySection config={siteConfig.gallery} />
      </main>

      {/* Professional Institutional Footer with Socials, Our Sites, Disclaimers & Copyright */}
      <footer className="border-t border-[#DED5C3] dark:border-[#1D212B] bg-[#ECE4D4] dark:bg-[#060607] transition-colors">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-14">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 pb-12 border-b border-[#D4CBB8] dark:border-[#181C24]">
            {/* Brand, Email & Social Icons */}
            <div className="lg:col-span-5 space-y-4">
              <div className="inline-flex items-center gap-3">
                <BrandMark className="w-7 h-4" />
                <span className="font-sans text-base font-medium tracking-tight text-[#161513] dark:text-[#E8DFC8]">
                  {siteConfig.header.brandMain}
                  <span className="text-[#D6001C]">{siteConfig.header.brandAccent}</span>
                </span>
              </div>

              <p className="text-sm leading-relaxed text-[#4A443B] dark:text-[#9E9482] max-w-md">
                {siteConfig.footer.tagline}
              </p>

              <div className="pt-1">
                <a
                  href={`mailto:${siteConfig.header.contactEmail}`}
                  className="inline-flex items-center gap-2 text-sm font-mono text-[#8A6820] dark:text-[#C4A35A] hover:text-[#161513] dark:hover:text-[#E8DFC8] transition-colors"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>{siteConfig.header.contactEmail}</span>
                </a>
              </div>

              {/* Modern Lucide-style Social Media Bar */}
              {visibleSocials.length > 0 && (
                <div className="pt-2 flex flex-wrap items-center gap-2.5">
                  {visibleSocials.map((soc) => (
                    <a
                      key={soc.id}
                      href={soc.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={soc.label}
                      title={soc.label}
                      className="inline-flex items-center justify-center w-9 h-9 rounded-md border border-[#CBBFA8] dark:border-[#222733] bg-[#F5F0E6] dark:bg-[#0D1117] text-[#3B362F] dark:text-[#B8AE99] hover:text-[#161513] dark:hover:text-[#E8DFC8] hover:border-[#161513] dark:hover:border-[#C4A35A] transition-colors"
                    >
                      <SocialPlatformIcon platform={soc.platform} className="w-4 h-4" />
                    </a>
                  ))}
                </div>
              )}
            </div>

            {/* Navigation & Editorial Resources */}
            <div className="lg:col-span-3 space-y-3">
              <h3 className="font-display text-lg font-semibold text-[#161513] dark:text-[#E8DFC8]">
                Navigation
              </h3>
              <ul className="space-y-2 text-sm text-[#4A443B] dark:text-[#9E9482]">
                {siteConfig.header.navLinks.map((link) => (
                  <li key={link.id}>
                    <a
                      href={link.href}
                      className="hover:text-[#161513] dark:hover:text-[#E8DFC8] transition-colors"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
                <li>
                  <button
                    type="button"
                    onClick={() => setRssOpen(true)}
                    className="hover:text-[#161513] dark:hover:text-[#E8DFC8] transition-colors cursor-pointer"
                  >
                    RSS 2.0 XML Feed
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setAdminOpen(true)}
                    className="inline-flex items-center gap-1.5 text-[#8A6820] dark:text-[#C4A35A] hover:underline transition-colors cursor-pointer"
                  >
                    <Settings className="w-3.5 h-3.5" />
                    <span>Admin Backoffice</span>
                  </button>
                </li>
              </ul>
            </div>

            {/* Our Sites & Network URLs */}
            <div className="lg:col-span-4 space-y-3">
              <h3 className="font-display text-lg font-semibold text-[#161513] dark:text-[#E8DFC8]">
                Our Sites &amp; Projects
              </h3>
              {siteConfig.footer.ourSites.length === 0 ? (
                <p className="text-xs text-[#5A5347] dark:text-[#7D7565]">
                  No external site URLs configured. Add links in Admin Backoffice.
                </p>
              ) : (
                <ul className="space-y-3">
                  {siteConfig.footer.ourSites.map((site) => (
                    <li key={site.id} className="text-sm">
                      <a
                        href={site.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 font-medium text-[#161513] dark:text-[#E8DFC8] hover:text-[#D6001C] dark:hover:text-[#C4A35A] transition-colors"
                      >
                        <span>{site.label}</span>
                        <ExternalLink className="w-3 h-3 text-[#6D6456] dark:text-[#9E9482]" />
                      </a>
                      {site.description && (
                        <p className="text-xs text-[#5A5347] dark:text-[#8F8674] mt-0.5">
                          {site.description}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {/* Disclaimers & Copyright */}
          <div className="pt-8 space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs leading-relaxed text-[#5A5347] dark:text-[#7D7565]">
              <p>{siteConfig.footer.regulatoryDisclaimer}</p>
              <p>{siteConfig.footer.privacyNotice}</p>
            </div>

            <div className="pt-4 border-t border-[#D4CBB8] dark:border-[#14171E] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[#5A5347] dark:text-[#8F8674]">
              <p>{siteConfig.footer.copyrightText}</p>
              <p className="font-mono text-[11px]">Palawan Island · London · Texas</p>
            </div>
          </div>
        </div>
      </footer>

      {/* Interactive Modals */}
      <RssModal
        open={rssOpen}
        stories={sortedStories}
        onClose={() => setRssOpen(false)}
      />

      <ContactModal
        open={contactOpen}
        email={siteConfig.header.contactEmail}
        onClose={() => setContactOpen(false)}
      />

      <AdminBackoffice
        open={adminOpen}
        config={siteConfig}
        onUpdateConfig={setSiteConfig}
        onClose={() => setAdminOpen(false)}
      />
    </div>
  );
}
