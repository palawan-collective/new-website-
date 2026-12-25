import { ToolsBand } from './components/ToolsBand';
import { DailyNoteBand } from './components/DailyNoteBand';
import { StoryMedia } from './components/StoryMedia';
import { SiteFooter } from './components/SiteFooter';
import { IcmFilesSection } from './components/IcmFilesSection';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  ArrowUpDown,
  ChevronDown,
  CheckCircle2,
  KeyRound,
  MapPin,
  Menu,
  Moon,
  Rss,
  Search,
  ShieldCheck,
  Sun,
  Terminal,
  X,
} from 'lucide-react';
import { AdminBackoffice } from './components/AdminBackoffice';
import { trackAnchorClick, trackEvent } from './analytics';
import { BrandMark, GoldenArcBackdrop } from './components/BrandMark';
import { StoryPage } from './components/StoryPage';
import { readServerStories } from './data/storyBackend';
import { storyCovers, storyPath } from './data/storyCovers';
import { TechStackSection } from './components/TechStackSection';
import { ServicesSection } from './components/ServicesSection';
import { GallerySection } from './components/GallerySection';
import { RssModal } from './components/UtilitiesModal';
import { WorkflowInquiryModal } from './components/WorkflowInquiryModal';
import type { SentWorkflowInquiry } from './data/workflowInquiry';
import { WorldClockBar } from './components/WorldClockBar';
import { CATEGORY_LABELS, DEFAULT_SITE_CONFIG } from './data/defaultSite';
import { AiPlatformEntry, NavLinkItem, SiteConfig, StoryCategory } from './types/site';

const SITE_CONFIG_STORAGE_KEY = 'merqato_site_config_v4';
const LEGACY_V3_STORAGE_KEY = 'merqato_site_config_v3';
const LEGACY_V2_STORAGE_KEY = 'merqato_site_config_v2';
const THEME_STORAGE_KEY = 'merqato_theme_mode_v1';
const PALAWAN_WINDY_EMBED = 'https://embed.windy.com/embed.html?type=map&location=coordinates&metricRain=default&metricTemp=default&metricWind=default&zoom=6&overlay=wind&product=ecmwf&level=surface&lat=7.776&lon=122.278&detailLat=9.738&detailLon=118.735&detail=true&pressure=true&message=true';
/** Owner/agent access rooms, linked from the header. Every destination requires its own sign-in. */
const ACCESS_LINKS = [
  { label: 'Workstation', description: 'HQ — projects, services, agent runs', href: 'https://work.merqato.digital' },
  { label: 'Code — Forgejo', description: 'Private repositories and history', href: 'https://code.merqato.digital' },
  { label: 'Coolify', description: 'Deploys and servers', href: 'https://coolify.merqato.digital' },
  { label: 'Social Studio', description: 'Branded graphics studio', href: 'https://social.merqato.digital' },
] as const;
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

const LEGACY_NAV_IDS = new Set(['nav-dispatch', 'nav-pillars', 'nav-gallery', 'nav-free-tools']);
const LEGACY_NAV_HREFS = new Set(['#pillars', '#gallery', '#free-tools', '#tools']);

/**
 * Header navigation is now Field Notes · Services · Tools · Solutions.
 * Saved configs from before /solutions/ existed (or with legacy section links)
 * are replaced in memory with the four approved links. Once a saved config
 * includes /solutions/, admin edits are respected as-is.
 */
function normalizeNavLinks(links: NavLinkItem[] | undefined): NavLinkItem[] {
  const defaults = DEFAULT_SITE_CONFIG.header.navLinks.map((link) => ({ ...link }));
  if (!Array.isArray(links) || !links.length) return defaults;
  const hasLegacy = links.some(
    (link) =>
      !link ||
      typeof link.href !== 'string' ||
      typeof link.label !== 'string' ||
      LEGACY_NAV_IDS.has(link.id) ||
      LEGACY_NAV_HREFS.has(link.href),
  );
  if (hasLegacy || !links.some((link) => link.href === '/solutions/')) return defaults;
  return links.map((link) => ({ id: link.id || `nav-${link.href}`, label: link.label, href: link.href }));
}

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
      infrastructure: rawStack.infrastructure.map((item) => item.id === 'infra-github' && item.logoPreset === 'github' ? {
        ...item,
        name: 'Forgejo 17.0',
        role: 'SELF-HOSTED, LIGHTWEIGHT, OPEN-SOURCE SOFTWARE FORGE',
        logoPreset: 'forgejo' as const,
        url: 'https://forgejo.org/',
        customImage: undefined,
      } : ({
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
    // Header navigation: legacy saved links (before /tools/ and /solutions/)
    // fall back to the four approved links in memory.
    const migratedNavLinks = normalizeNavLinks(parsed.header?.navLinks);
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
      footer: {
        ...DEFAULT_SITE_CONFIG.footer,
        ...parsed.footer,
        copyrightText: parsed.footer?.copyrightText === '© 2026 merQato.digital · David. All rights reserved.'
          ? DEFAULT_SITE_CONFIG.footer.copyrightText
          : parsed.footer?.copyrightText ?? DEFAULT_SITE_CONFIG.footer.copyrightText,
      },
      stories: migratedStories,
    };
  } catch {
    return DEFAULT_SITE_CONFIG;
  }
}

function loadInitialTheme(): 'dark' | 'light' {
  const shared = document.cookie.match(/(?:^|;\s*)merqato_theme=(light|dark)(?:;|$)/)?.[1];
  if (shared === 'dark' || shared === 'light') return shared;
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    return saved === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export default function App() {
  const [storyPreview, setStoryPreview] = useState(() => {
    try { return sessionStorage.getItem('merqato-story-preview') === 'true'; } catch { return false; }
  });

  const previewStories = (active: boolean) => {
    try { sessionStorage.setItem('merqato-story-preview', String(active)); } catch { /* Preview still works on this page. */ }
    setStoryPreview(active);
  };

  const [siteConfig, setSiteConfig] = useState<SiteConfig>(()=>({...DEFAULT_SITE_CONFIG,stories:loadInitialConfig().stories}));
  const configRef = useRef(siteConfig);
  const [configSync,setConfigSync]=useState('Loading shared settings…');
  const [needsMigration,setNeedsMigration]=useState(false);
  const serverReady=useRef(false);
  const adminOpenRef=useRef(false);
  const dirty=useRef<Partial<SiteConfig>>({});
  const saveQueue=useRef<Promise<void>>(Promise.resolve());
  const timer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined);
  const legacy=useRef(loadInitialConfig());
  const keys=['header','clock','timeline','techStack','gallery','footer'] as const;
  const publicPatch=(value:SiteConfig)=>({header:value.header,clock:value.clock,timeline:value.timeline,techStack:value.techStack,gallery:{...value.gallery,images:[]},footer:value.footer});
  const commitConfig=(next:SiteConfig)=>{configRef.current=next;setSiteConfig(next)};
  const readConfig=async()=>{
    const response=await fetch('/api/site-config',{cache:'no-store'});
    if(!response.ok)throw Error('Shared settings unavailable');
    const data=await response.json();
    if(!data.config||typeof data.config!=='object')throw Error('Invalid shared settings');
    return data.config as Partial<SiteConfig>;
  };
  const refreshConfig=async()=>{
    const shared=await readConfig();
    if(Object.keys(dirty.current).length)return;
    const hasShared=Object.keys(shared).length>0;
    const local = legacy.current;
    const hasLocalChanges=keys.some(k=>JSON.stringify(publicPatch(local)[k])!==JSON.stringify(publicPatch(DEFAULT_SITE_CONFIG)[k]));
    setNeedsMigration(!hasShared&&hasLocalChanges);
    const sharedHeader = (shared as Partial<SiteConfig>).header;
    commitConfig({
      ...DEFAULT_SITE_CONFIG,
      ...shared,
      header: {
        ...DEFAULT_SITE_CONFIG.header,
        ...sharedHeader,
        navLinks: normalizeNavLinks(sharedHeader?.navLinks),
      },
      stories: configRef.current.stories,
    });
    serverReady.current=true;
    setConfigSync(hasShared?'Shared settings loaded':'Ready to publish settings');
  };
  useEffect(()=>{
    let active=true;
    const load=()=>{if(active&&!Object.keys(dirty.current).length)void refreshConfig().catch(()=>{if(active)setConfigSync('Shared settings unavailable — retry by refreshing')})};
    load();
    const focus=()=>{if(document.visibilityState==='visible'&&!adminOpenRef.current)load()};
    window.addEventListener('focus',focus);
    document.addEventListener('visibilitychange',focus);
    const interval=setInterval(focus,30000);
    return()=>{active=false;window.removeEventListener('focus',focus);document.removeEventListener('visibilitychange',focus);clearInterval(interval)};
  },[]);
  const flushConfig=(pin:string):Promise<void>=>{
    clearTimeout(timer.current);
    const job=saveQueue.current.catch(()=>{}).then(async()=>{
      const patch=dirty.current;
      if(!Object.keys(patch).length)return;
      if(!serverReady.current)throw Error('Shared settings not loaded. Refresh before saving.');
      dirty.current={};
      setConfigSync('Saving to Neon…');
      try{
        const res=await fetch('/api/site-config',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+pin},body:JSON.stringify({config:patch})});
        if(!res.ok){const d=await res.json().catch(()=>({}));throw Error(d.error||'Save failed')}
        setConfigSync(Object.keys(dirty.current).length?'Unsaved changes':'Saved for all devices');
      }catch(e){dirty.current={...patch,...dirty.current};setConfigSync(e instanceof Error?e.message:'Save failed');throw e}
    });
    saveQueue.current=job;
    return job;
  };
  const updateSharedConfig=(next:SiteConfig,pin:string,immediate=false)=>{
    const before=publicPatch(configRef.current),after=publicPatch(next);
    for(const key of keys)if(JSON.stringify(before[key])!==JSON.stringify(after[key]))Object.assign(dirty.current,{[key]:after[key]});
    commitConfig(next);
    if(!Object.keys(dirty.current).length)return Promise.resolve();
    setConfigSync('Unsaved changes');
    clearTimeout(timer.current);
    if(immediate)return flushConfig(pin);
    timer.current=setTimeout(()=>{void flushConfig(pin).catch(()=>{})},650);
    return Promise.resolve();
  };
  const migrateDeviceSettings=async(pin:string)=>{
    Object.assign(dirty.current,publicPatch(legacy.current));
    await flushConfig(pin);
    setNeedsMigration(false);
    await refreshConfig();
  };
  const [theme, setTheme] = useState<'dark' | 'light'>(loadInitialTheme);
  const [activeCategory, setActiveCategory] = useState<StoryCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [rssOpen, setRssOpen] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  const [sentInquiry, setSentInquiry] = useState<SentWorkflowInquiry | null>(null);
  const [adminOpen, setAdminOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accessOpen, setAccessOpen] = useState(false);
  adminOpenRef.current=adminOpen;

  useEffect(() => {
      const onClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      const anchor = target?.closest('a');
      if (anchor instanceof HTMLAnchorElement) trackAnchorClick(anchor);
    };
    // Capture phase so clicks inside modals (which stop propagation) are still tracked.
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, []);

  useEffect(() => {
    if (contactOpen) trackEvent('contact_modal_open');
  }, [contactOpen]);

  useEffect(() => {
    if (!sentInquiry) return;
    const timer = window.setTimeout(() => setSentInquiry(null), 10000);
    return () => window.clearTimeout(timer);
  }, [sentInquiry]);

  useEffect(() => {
    const isDark = theme === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
    if (location.hostname === 'merqato.digital' || location.hostname.endsWith('.merqato.digital')) {
      document.cookie = `merqato_theme=${theme}; Domain=merqato.digital; Path=/; Max-Age=31536000; SameSite=Lax; Secure`;
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  const [liveStories, setLiveStories] = useState<SiteConfig['stories'] | null>(null);
  const [storyLoadSettled, setStoryLoadSettled] = useState(false);
  const refreshStories = async () => {
    setLiveStories(await readServerStories());
    previewStories(false);
  };

  useEffect(() => {
    let ignore = false;
    readServerStories().then(stories => {
      if (!ignore) setLiveStories(stories);
    }).catch(() => { /* Keep the built-in stories available if the backend is offline. */ })
      .finally(() => { if (!ignore) setStoryLoadSettled(true); });
    return () => { ignore = true; };
  }, []);

  const publicStories = useMemo(() => {
    const published = liveStories ?? DEFAULT_SITE_CONFIG.stories;
    if (!storyPreview) return published;
    const localIds = new Set(siteConfig.stories.map(story => story.id));
    return [...siteConfig.stories, ...published.filter(story => !localIds.has(story.id))];
  }, [liveStories, siteConfig.stories, storyPreview]);

  const sortedStories = useMemo(() => {
    return publicStories.filter(story => story.visible !== false).sort((a, b) => {
      const diff = new Date(b.isoDate).getTime() - new Date(a.isoDate).getTime();
      return sortOrder === 'newest' ? diff : -diff;
    });
  }, [publicStories, sortOrder]);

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

  // The newest featured story gets a full spotlight above the timeline, so a
  // visitor immediately sees where to start. Hidden while filtering or searching.
  const spotlightStory = useMemo(() => {
    if (activeCategory !== 'all' || searchQuery.trim()) return null;
    return publicStories
      .filter((story) => story.visible !== false && story.featured)
      .sort((a, b) => b.isoDate.localeCompare(a.isoDate))[0] ?? null;
  }, [publicStories, activeCategory, searchQuery]);

  const timelineStories = spotlightStory
    ? filteredStories.filter((story) => story.id !== spotlightStory.id)
    : filteredStories;

  const isDark = theme === 'dark';
  const prefersReducedMotion = useReducedMotion();

  if (window.location.pathname === '/gallery' || window.location.pathname === '/gallery/') return <main className="min-h-screen bg-[#F5F0E6] text-[#161513] dark:bg-[#080808] dark:text-[#E8DFC8]"><GallerySection config={siteConfig.gallery} archive /></main>;

  const storySegment = window.location.pathname.match(/^\/stories\/([^/]+)\/?$/)?.[1];
  if (storySegment) {
    const stories = publicStories.filter(story => story.visible !== false).sort((a, b) => b.isoDate.localeCompare(a.isoDate));
    const index = stories.findIndex((story) => encodeURIComponent(story.id) === storySegment);
    if (index < 0) {
      if (!liveStories && !storyPreview && !storyLoadSettled) {
        return <main className="max-w-3xl mx-auto p-8">Loading story…</main>;
      }
      return (
        <main className="max-w-3xl mx-auto p-8">
          <h1 className="font-display text-4xl mb-4">Story not found</h1>
          <a className="underline" href="/#timeline">Back to Field Notes</a>
        </main>
      );
    }
    return (
          <>
            <StoryPage
            story={stories[index]}
            defaultPaperMode={!isDark}
            newerStory={stories[index - 1]}
            olderStory={stories[index + 1]}
            onOpenContact={() => setContactOpen(true)}
          />

          <WorkflowInquiryModal
            open={contactOpen}
            email={siteConfig.header.contactEmail}
            onClose={() => setContactOpen(false)}
            onSuccess={(result) => {
              setContactOpen(false);
              setSentInquiry(result);
            }}
          />

          {sentInquiry && (
            <div
              role="status"
              aria-live="polite"
              className="fixed bottom-4 left-1/2 z-[120] flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 items-start gap-2.5 rounded-lg border border-[#B9D6C2] bg-[#EEF6F0] px-4 py-3 text-sm leading-relaxed text-[#1D4B2C] shadow-lg dark:border-[#2E5A3C] dark:bg-[#122016] dark:text-[#B7E4C4]"
            >
              <CheckCircle2 aria-hidden="true" className="mt-0.5 h-4 w-4 flex-none" />
              <p className="min-w-0 flex-1">
                Thank you, {sentInquiry.name.split(/\s+/)[0] || sentInquiry.name}. Your request is with us — we’ll reply to {sentInquiry.email}
                {sentInquiry.whatsapp ? ' or on WhatsApp' : ''} within one business day.
              </p>
              <button
                type="button"
                onClick={() => setSentInquiry(null)}
                aria-label="Dismiss confirmation"
                className="-m-1 grid h-9 w-9 flex-none cursor-pointer place-items-center rounded-md hover:bg-black/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4B2C] dark:hover:bg-white/10 dark:focus-visible:outline-[#B7E4C4]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}
        </>
            );
          }

          return (
    <div className="min-h-screen bg-[#F5F0E6] text-[#161513] dark:bg-[#080808] dark:text-[#E8DFC8] flex flex-col transition-colors duration-200">
      {/* Header: Unified 3-Zone Navigation + Theme Toggle + Mobile Drawer + Uniform World Digital Clock Bar */}
      <header className="relative z-30 border-b border-[#DED5C3] dark:border-[#1D212B] bg-[#F5F0E6] dark:bg-[#080808] transition-colors">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-2 sm:gap-6">
          {/* Zone 1: Single-line brand mark + wordmark */}
          <a
            href="#top"
            className="inline-flex items-center gap-1.5 sm:gap-3 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8A6820] dark:focus-visible:ring-[#C4A35A] rounded-sm"
          >
            <BrandMark className="w-7 h-4 sm:w-8 sm:h-5" />
            <span className="font-sans text-base sm:text-lg font-medium tracking-tight text-[#161513] dark:text-[#E8DFC8]">
              {siteConfig.header.brandMain}
              <span className="text-[#D6001C]">{siteConfig.header.brandAccent}</span>
            </span>
          </a>

          {/* Zone 2: Editable single-line navigation links */}
          <nav className="hidden lg:flex items-center gap-5 lg:gap-7 text-sm text-[#5A5347] dark:text-[#B8AE99]">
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

          {/* Zone 3: Access menu + Theme Toggle + Primary CTA (+ mobile menu button on < md) */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <div className="relative" onKeyDown={(e) => { if (e.key === 'Escape') setAccessOpen(false); }}>
              <button
                type="button"
                onClick={() => setAccessOpen((prev) => !prev)}
                aria-expanded={accessOpen}
                aria-haspopup="menu"
                className="inline-flex items-center gap-1.5 h-9 px-2.5 sm:px-3 rounded-md border border-[#D4CBB8] dark:border-[#222733] bg-[#ECE4D4] dark:bg-[#0D1117] text-[#161513] dark:text-[#E8DFC8] hover:border-[#8A6820] dark:hover:border-[#C4A35A] transition-colors cursor-pointer text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C4A35A]"
                title="Owner access — Workstation, Code, Coolify, Social Studio, Site Admin"
              >
                <KeyRound className="w-4 h-4" />
                <span className="hidden sm:inline">Access</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${accessOpen ? 'rotate-180' : ''}`} />
              </button>
              {accessOpen && (
                <>
                  <button type="button" aria-label="Close access menu" className="fixed inset-0 z-10 cursor-default" onClick={() => setAccessOpen(false)} />
                  <div role="menu" aria-label="Access" className="absolute right-0 top-full z-20 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-md border border-[#D4CBB8] dark:border-[#222733] bg-[#ECE4D4] dark:bg-[#0D1117] shadow-lg p-1.5">
                    {ACCESS_LINKS.map((link) => (
                      <a key={link.href} href={link.href} target="_blank" rel="noreferrer" role="menuitem" onClick={() => setAccessOpen(false)} className="block rounded px-2.5 py-2 hover:bg-[#161513]/5 dark:hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C4A35A]">
                        <span className="block text-sm font-medium text-[#161513] dark:text-[#E8DFC8]">{link.label}</span>
                        <span className="block text-xs text-[#5A5347] dark:text-[#B8AE99]">{link.description}</span>
                      </a>
                    ))}
                    <button type="button" role="menuitem" onClick={() => { setAccessOpen(false); setAdminOpen(true); }} className="block w-full text-left rounded px-2.5 py-2 hover:bg-[#161513]/5 dark:hover:bg-white/5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C4A35A]">
                      <span className="block text-sm font-medium text-[#161513] dark:text-[#E8DFC8]">Site Admin</span>
                      <span className="block text-xs text-[#5A5347] dark:text-[#B8AE99]">Stories, header, footer — PIN required</span>
                    </button>
                  </div>
                </>
              )}
            </div>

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
              className="hidden min-[420px]:inline-flex px-2 sm:px-4 py-2 text-xs font-medium rounded-md bg-[#161513] text-[#F5F0E6] dark:bg-[#C4A35A] dark:text-[#080808] hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C4A35A]"
            >
              {siteConfig.header.ctaLabel}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-md border border-[#D4CBB8] dark:border-[#222733] bg-[#ECE4D4] dark:bg-[#0D1117] text-[#161513] dark:text-[#E8DFC8] hover:border-[#8A6820] dark:hover:border-[#C4A35A] transition-colors cursor-pointer"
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
            className="lg:hidden border-t border-[#DED5C3] dark:border-[#181C24] bg-[#ECE4D4] dark:bg-[#0A0D12] px-4 py-3 space-y-1"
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
            <div className="border-t border-[#DED5C3] dark:border-[#181C24] mt-2 pt-2">
              <p className="px-2 py-1 text-xs font-semibold uppercase tracking-wider text-[#5A5347] dark:text-[#B8AE99]">Access</p>
              {ACCESS_LINKS.map((link) => (
                <a key={link.href} href={link.href} target="_blank" rel="noreferrer" onClick={() => setMobileMenuOpen(false)} className="block py-2 px-2 text-sm text-[#2C2924] dark:text-[#CFC6B2] hover:text-[#161513] dark:hover:text-[#E8DFC8] rounded-md">
                  {link.label}
                </a>
              ))}
              <button type="button" onClick={() => { setMobileMenuOpen(false); setAdminOpen(true); }} className="block w-full py-2 px-2 text-left text-sm text-[#2C2924] dark:text-[#CFC6B2] hover:text-[#161513] dark:hover:text-[#E8DFC8] rounded-md cursor-pointer">
                Site Admin
              </button>
            </div>
            <button type="button" onClick={() => { setMobileMenuOpen(false); setContactOpen(true); }}
              className="block min-h-11 px-2 text-left text-sm underline min-[420px]:hidden">
              {siteConfig.header.ctaLabel}
            </button>
          </nav>
        )}

        <WorldClockBar config={siteConfig.clock} />
      </header>

      <DailyNoteBand />

      <main id="top" className="flex-1">
        {storyPreview && (
          <div className="flex flex-wrap items-center justify-center gap-x-4 bg-[#161513] px-4 py-2 text-sm text-[#F5F0E6]">
            <span>Story preview · visible only in this tab</span>
            <button type="button" onClick={() => previewStories(false)} className="min-h-11 cursor-pointer underline">Exit preview</button>
          </div>
        )}
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b border-[#DED5C3] dark:border-[#1B1F28]">
          <GoldenArcBackdrop />
          <div className="relative max-w-[1200px] mx-auto px-5 sm:px-8 pt-8 sm:pt-12 lg:pt-14 pb-10 sm:pb-12">
            {/* Editorial masthead — essay issue mark, per brand references */}
            <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 pb-4 sm:pb-5 mb-8 sm:mb-10 border-b border-[#161513]/70 dark:border-[#E8DFC8]/40">
              <p className="font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.22em] text-[#161513] dark:text-[#E8DFC8]">
                N° 01 — MerQato Digital
              </p>
              <p className="font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.22em] text-[#6D6456] dark:text-[#8F8674]">
                San Vicente, Palawan
                <span className="hidden sm:inline"> — 9.8349° N, 118.7384° E</span>
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-12 items-stretch">
              {/* Left Column: Poster headline, short proof, CTAs */}
              <div className="min-w-0">
                <div>
                  <p className="font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.22em] text-[#8A6820] dark:text-[#C4A35A] mb-4 sm:mb-5">
                    Bookings · Inquiries · Books
                  </p>

                  <h1 className="font-display font-semibold text-[clamp(2.9rem,11vw,3.6rem)] sm:text-[3.9rem] lg:text-[4.4rem] leading-[0.98] tracking-[-0.01em] text-[#161513] dark:text-[#E8DFC8]">
                    <span className="block">The work gets</span>
                    <span className="block">done without you.</span>
                    <span className="block not-italic text-[#D6001C] dark:text-[#E60023]">You approve it</span>
                    <span className="block not-italic text-[#D6001C] dark:text-[#E60023]">from your phone.</span>
                  </h1>

                  <p className="mt-5 sm:mt-6 text-base sm:text-[17px] leading-[1.6] text-[#3B362F] dark:text-[#C8BEA8] max-w-[52ch]">
                    We build small teams of agents that answer your inquiries, hold your bookings, and
                    keep your books. The work lands finished, and you approve what leaves the building.
                    Built in Palawan, installed on infrastructure you control.
                  </p>
                </div>

                <div className="mt-7 sm:mt-8 flex flex-wrap items-center gap-3 sm:gap-4">
                  <a
                    href="#services"
                    className="field-cta"
                  >
                    <span>What we take off your plate</span>
                    <ArrowRight className="w-4 h-4" />
                  </a>
                  <a
                    href="#timeline"
                    className="inline-flex min-h-11 items-center text-sm font-medium text-[#161513] underline decoration-[#D6001C]/40 decoration-2 underline-offset-4 transition-colors hover:decoration-[#D6001C] dark:text-[#E8DFC8] dark:decoration-[#E60023]/50 dark:hover:decoration-[#E60023]"
                  >
                    See it already running
                  </a>
                </div>
              </div>

              <figure className="min-w-0 flex flex-col">
                <div className="overflow-hidden bg-[#F5F0E6] lg:flex-1 lg:relative">
                    <motion.img
                      src="/assets/field-notes/sovereign-fingerprint.webp"
                      alt="A hand lifts a translucent sheet bearing a crimson fingerprint from a stack of field records."
                      width={1200}
                      height={590}
                      fetchPriority="high"
                      initial={prefersReducedMotion ? false : { scale: 1.055 }}
                      animate={{ scale: 1 }}
                      transition={{ duration: 1.2, ease: 'easeOut' }}
                      className="block h-auto w-full lg:absolute lg:inset-0 lg:h-full lg:object-cover lg:object-[58%_center]"
                    />
                </div>
                <figcaption className="mt-3 font-display text-2xl font-semibold leading-tight">
                  Every record kept. On a server you own.
                </figcaption>
              </figure>
            </div>

          </div>
        </section>

        <ServicesSection onContact={() => setContactOpen(true)} />

        {/* Why — the operator note */}
        <section id="why" aria-labelledby="intro-heading" className="scroll-mt-[128px] border-b border-[#DED5C3] dark:border-[#1B1F28]">
          <div className="mx-auto grid max-w-[1200px] items-center gap-8 px-5 py-16 sm:px-8 sm:py-20 md:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] lg:gap-12">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#8A6820] dark:text-[#C4A35A] sm:text-[11px]">
                Why we do this
              </p>
              <h2 id="intro-heading" className="mt-4 max-w-[23ch] font-display text-4xl font-semibold leading-[1.06] text-[#161513] dark:text-[#E8DFC8] sm:text-5xl lg:text-6xl">
                I would rather run my resort than <em className="text-[#D6001C] dark:text-[#FF5369]">run a spreadsheet.</em>
              </h2>
              <div className="mt-5 max-w-[62ch] space-y-4 text-base leading-relaxed text-[#3B362F] sm:text-[17px] dark:text-[#C8BEA8]">
                <p>In 2018 I started running an off-grid resort in San Vicente. Solar, permits, rooms, guests, receipts — all of it mine to hold together.</p>
                <p>The part I hated was never the interesting part. It was the answering, the double-checking, the writing it down. So we built agents that do that part, and I stopped being the bottleneck in my own business.</p>
                <p>MerQato Digital exists to hand that back to other people. Not a dashboard to learn. The same work, finished, waiting for your approval.</p>
              </div>
            </div>
            <img src="/assets/field-notes/open-window.webp" alt="An ink drawing of a crimson-tabbed folder beside an open window."
              width={620} height={797} loading="lazy" decoding="async"
              className="mx-auto block max-h-[26rem] w-full max-w-xs object-contain md:max-h-none md:max-w-md" />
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

          {/* Featured spotlight: the newest featured story, shown big above the list */}
          {spotlightStory && (
            <motion.article
              initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.4, ease: 'easeOut' }}
              className="mt-8 overflow-hidden rounded-xl border border-[#D4CBB8] bg-[#ECE4D4] dark:border-[#C4A35A]/30 dark:bg-[#0D1117]"
            >
              <a
                href={storyPath(spotlightStory.id)}
                className="group grid md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] focus-visible:outline-2 focus-visible:outline-[#D6001C]"
              >
                <div className="relative order-1 min-h-[220px] bg-[#F5F0E6] dark:bg-[#080808] md:order-2 md:min-h-[340px]">
                  {spotlightStory.media?.kind === 'image' ? (
                    <StoryMedia media={spotlightStory.media} className="absolute inset-0 h-full w-full object-cover" />
                  ) : storyCovers[spotlightStory.id] ? (
                    <img {...storyCovers[spotlightStory.id]} loading="eager" className="absolute inset-0 h-full w-full object-cover" />
                  ) : null}
                </div>
                <div className="order-2 flex flex-col justify-center p-6 sm:p-8 md:order-1 md:p-10">
                  <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#D6001C] dark:text-[#FF5369] sm:text-[11px]">
                    Featured story · {spotlightStory.dateLabel}
                  </p>
                  <h3 className="mt-3 font-display text-3xl font-semibold leading-[1.06] text-[#161513] transition-colors group-hover:text-[#D6001C] dark:text-[#E8DFC8] dark:group-hover:text-[#FF5369] sm:text-4xl lg:text-[2.6rem]">
                    {spotlightStory.title}
                  </h3>
                  <p className="mt-4 max-w-[52ch] text-[15px] leading-relaxed text-[#3B362F] dark:text-[#CFC6B2] sm:text-base">
                    {spotlightStory.summary}
                  </p>
                  <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-xs text-[#5A5347] dark:text-[#9E9482]">
                    <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" />{spotlightStory.location}</span>
                    <span>{spotlightStory.readTime}</span>
                    <span>{spotlightStory.issueNumber}</span>
                  </div>
                  <span className="mt-6 inline-flex w-fit items-center gap-2 rounded-md bg-[#D6001C] px-4 py-2.5 text-sm font-semibold text-[#F5EFE2] transition-colors group-hover:bg-[#B60212]">
                    Read the full story
                    <ArrowRight className="h-4 w-4" />
                  </span>
                </div>
              </a>
            </motion.article>
          )}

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
                {timelineStories.map((story, idx) => {
                  const isLast = idx === timelineStories.length - 1;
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
                            {story.issueNumber} · {story.location} · {story.readTime}{story.featured && ' · Featured'}
                          </span>
                        </div>

                        {(story.media || storyCovers[story.id]) && (
                          <a href={storyPath(story.id)} aria-label={story.title} className="block mb-4 focus-visible:outline-2 focus-visible:outline-[#D6001C]">
                            {story.media?.kind === 'image' ? (
                              <StoryMedia media={story.media} className="w-full h-44 sm:h-56 object-cover bg-[#F5F0E6]" />
                            ) : storyCovers[story.id] ? (
                              <img {...storyCovers[story.id]} loading="lazy" className="w-full h-44 sm:h-56 object-cover bg-[#F5F0E6]" />
                            ) : null}
                            {story.media?.kind === 'video' && <span className="mt-2 inline-block text-sm underline">Watch story video</span>}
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

        {/* Free tools + ICM files — kept, moved down, labelled honestly */}
        <section id="free-tools" className="scroll-mt-[128px] border-t border-[#DED5C3] dark:border-[#1B1F28]">
          <div className="mx-auto max-w-[1200px] px-5 pt-14 sm:px-8 sm:pt-16">
            <div className="flex flex-col gap-3 pb-2 sm:flex-row sm:items-baseline sm:justify-between sm:gap-8">
              <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#8A6820] dark:text-[#C4A35A] sm:text-[11px]">
                Free, and not the product
              </p>
              <p className="max-w-[46ch] text-[15px] leading-relaxed text-[#3B362F] dark:text-[#C8BEA8]">
                The tools below are the workshop, not the work. Take them, use them, pay nothing.
              </p>
            </div>
          </div>
          <div className="mx-auto max-w-[1200px] px-5 pb-16 sm:px-8 sm:pb-20">
            <ToolsBand />
            <IcmFilesSection />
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
                zero proprietary ICM (Interpretable Context Methodology) keys, no ad trackers, and
                privacy-focused product analytics, with full Markdown/RSS portability. If you are building off-grid hospitality, navigating
                Palawan compliance, or hardening your own data stack, let’s compare notes.
              </p>
            </div>

            <div className="lg:col-span-5 flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-3">
              <button
                type="button"
                onClick={() => setContactOpen(true)}
                className="field-cta"
              >
                <span>Write to {siteConfig.header.contactEmail}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setRssOpen(true)}
                className="field-cta"
              >
                <span>Inspect &amp; Download RSS Feed</span>
                <Rss className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </section>

        <GallerySection config={siteConfig.gallery} />

        {/* Editorial field desk: shared responsive layout for external readers. */}
        <section id="publications" aria-labelledby="field-desk-heading" className="max-w-[1200px] mx-auto w-full px-5 sm:px-8 pb-10 sm:pb-14">
          <div className="border-t border-[#DED5C3] dark:border-[#282520] pt-8 sm:pt-10">
            <p className="mb-2 font-mono text-xs text-[#8A6820] dark:text-[#C4A35A]">From the Field</p>
            <h2 id="field-desk-heading" className="font-display text-3xl sm:text-4xl font-semibold mb-6">Publications &amp; Island Conditions</h2>
            <div className="grid grid-cols-1 lg:grid-cols-[3fr_2fr] gap-8 lg:gap-6">
              <div className="min-w-0 flex flex-col">
                <h3 id="publication-heading" className="font-display text-2xl font-semibold mb-3">Digital publication</h3>
                <div className="overflow-hidden border border-[#DED5C3] dark:border-[#282520] bg-[#ECE4D4] dark:bg-[#0D1117]">
                  <iframe
                    title="MerQato digital publication"
                    allowFullScreen
                    allow="autoplay; fullscreen; clipboard-write"
                    scrolling="no"
                    loading="lazy"
                    className="block"
                    style={{ width: '100%', height: '400px', border: 0 }}
                    src="https://heyzine.com/flip-book/ff6d06076a.html"
                  />
                </div>
                <a href="https://heyzine.com/flip-book/ff6d06076a.html" target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex self-start items-center gap-2 text-sm font-medium text-[#D6001C] dark:text-[#E8DFC8] hover:underline underline-offset-4">
                  Read full edition <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </div>
              <div className="min-w-0 flex flex-col">
                <h3 id="palawan-weather-heading" className="font-display text-2xl font-semibold mb-3">Palawan weather</h3>
                <div className="overflow-hidden border border-[#DED5C3] dark:border-[#282520] bg-[#ECE4D4] dark:bg-[#0D1117]">
                  <iframe
                    title="Palawan weather map by Windy"
                    src={PALAWAN_WINDY_EMBED}
                    loading="lazy"
                    allowFullScreen
                    className="block h-[400px] w-full border-0"
                  />
                </div>
                <a href="https://www.windy.com/9.738/118.735" target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex self-start items-center gap-2 text-sm font-medium text-[#D6001C] dark:text-[#E8DFC8] hover:underline underline-offset-4">
                  Explore live weather <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter config={siteConfig} onAdmin={() => setAdminOpen(true)} />

      {/* Interactive Modals */}
      <RssModal
        open={rssOpen}
        stories={sortedStories}
        onClose={() => setRssOpen(false)}
      />

      <WorkflowInquiryModal
        open={contactOpen}
        email={siteConfig.header.contactEmail}
        onClose={() => setContactOpen(false)}
        onSuccess={(result) => {
          setContactOpen(false);
          setSentInquiry(result);
        }}
      />

      {sentInquiry && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 left-1/2 z-[120] flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 items-start gap-2.5 rounded-lg border border-[#B9D6C2] bg-[#EEF6F0] px-4 py-3 text-sm leading-relaxed text-[#1D4B2C] shadow-lg dark:border-[#2E5A3C] dark:bg-[#122016] dark:text-[#B7E4C4]"
        >
          <CheckCircle2 aria-hidden="true" className="mt-0.5 h-4 w-4 flex-none" />
          <p className="min-w-0 flex-1">
            Thank you, {sentInquiry.name.split(/\s+/)[0] || sentInquiry.name}. Your request is with us — we’ll reply to {sentInquiry.email}
            {sentInquiry.whatsapp ? ' or on WhatsApp' : ''} within one business day.
          </p>
          <button
            type="button"
            onClick={() => setSentInquiry(null)}
            aria-label="Dismiss confirmation"
            className="-m-1 grid h-9 w-9 flex-none cursor-pointer place-items-center rounded-md hover:bg-black/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4B2C] dark:hover:bg-white/10 dark:focus-visible:outline-[#B7E4C4]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      <AdminBackoffice
        open={adminOpen}
        config={siteConfig}
        liveStories={liveStories ?? DEFAULT_SITE_CONFIG.stories}
        onUpdateConfig={updateSharedConfig}
        configSync={configSync}
        needsMigration={needsMigration}
        onMigrateConfig={migrateDeviceSettings}
        onFlushConfig={flushConfig}
        onServerStoriesChanged={refreshStories}
        onSaveStories={(stories) => {
          const next = { ...configRef.current, stories };
          commitConfig(next);
        }}
        onPreviewStories={() => {
          previewStories(true);
          setAdminOpen(false);
          window.location.hash = 'timeline';
        }}
        onClose={() => setAdminOpen(false)}
      />
    </div>
  );
}
