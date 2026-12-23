import { readServerStories, writeServerStory, type StoryAction } from '../data/storyBackend';
import { exportStoryRelease } from '../data/storyPublishing';
import { describeStoryFile, saveStoryMedia, STORY_MEDIA_TYPES } from '../data/storyMedia';
import { StoryBodyEditor, uploadInline } from './StoryBodyEditor';
import { StoryMedia } from './StoryMedia';
import React, { useEffect, useState } from 'react';
import {
  Check,
  Download,
  Lock,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { CATEGORY_LABELS, DEFAULT_SITE_CONFIG } from '../data/defaultSite';
import {
  CustomSiteLink,
  IllustrationKey,
  NavLinkItem,
  SiteConfig,
  StoryCategory,
  StoryEntry,
  StoryMedia as StoryMediaType,
} from '../types/site';
import { SocialPlatformIcon } from './SocialIcons';
import { TechStackAdminTab } from './TechStackAdminTab';
import { GalleryAdminTab } from './GalleryAdminTab';
import { DailyNoteAdminTab } from './DailyNoteAdminTab';
import { ToolsAdminTab } from './ToolsAdminTab';
import { adminRememberDays, forgetAdminKey, readAdminKey, saveAdminKey } from '../data/adminSession';

interface AdminBackofficeProps {
  open: boolean;
  config: SiteConfig;
  liveStories: StoryEntry[];
  onUpdateConfig: (next: SiteConfig, pin: string, immediate?: boolean) => Promise<void>;
  configSync: string;
  needsMigration: boolean;
  onMigrateConfig: (pin: string) => Promise<void>;
  onFlushConfig: (pin: string) => Promise<void>;
  onClose: () => void;
  onPreviewStories: () => void;
  onSaveStories: (stories: StoryEntry[]) => void;
  onServerStoriesChanged: () => Promise<void>;
}

type AdminTab = 'today' | 'stories' | 'tools' | 'stack' | 'gallery' | 'header' | 'footer' | 'backup';

const ILLUSTRATION_OPTIONS: { value: IllustrationKey; label: string }[] = [
  { value: 'sovereign-node', label: 'Sovereign Node & Gears' },
  { value: 'laptop-route', label: 'Laptop & Sea Corridor' },
  { value: 'fingerprint-security', label: 'Fingerprint & Documents' },
  { value: 'hospitality-ledger', label: 'Hospitality Ledger' },
  { value: 'compliance-seal', label: 'SEC / BIR Compliance Seal' },
  { value: 'ecc-coastal', label: 'Coastal ECC Contours' },
  { value: 'community-compass', label: 'Community Drafting Compass' },
  { value: 'solar-microgrid', label: 'Solar PV & Battery Microgrid' },
];

function formatStoryDate(date: string) {
  return new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric', timeZone: 'UTC' })
    .format(new Date(date + 'T00:00:00Z'));
}

function createBlankStory(nextNum: number): StoryEntry {
  const isoDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Manila' }).format(new Date());
  return {
    id: `story-${Date.now()}`,
    issueNumber: `N° ${String(nextNum).padStart(2, '0')}`,
    dateLabel: formatStoryDate(isoDate),
    visible: false,
    isoDate,
    location: 'Palawan Island',
    era: 'Now',
    category: 'now-data-models',
    tags: ['field-note'],
    title: '',
    highlightWord: '',
    summary: '',
    readTime: '',
    illustration: 'sovereign-node',
    pullQuote: '',
    paragraphs: [''],
    fieldNotes: [{ label: 'Location', detail: 'Palawan Island' }],
  };
}

export const AdminBackoffice: React.FC<AdminBackofficeProps> = ({
  open,
  config,
  liveStories,
  onUpdateConfig: updateShared,
  configSync, needsMigration, onMigrateConfig, onFlushConfig,
  onClose: closeAdmin,
  onPreviewStories,
  onSaveStories,
  onServerStoriesChanged,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>('today');
  const [editingStory, setEditingStory] = useState<StoryEntry | null>(null);
  const [isNewStory, setIsNewStory] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [importText, setImportText] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [storyError, setStoryError] = useState('');
  const [mediaFile, setMediaFile] = useState<File>();
  const [storyBusy, setStoryBusy] = useState(false);
  const [exportError, setExportError] = useState('');
  const [exporting, setExporting] = useState(false);
  const [publishingKey, setPublishingKey] = useState('');
  const [serverStories, setServerStories] = useState<StoryEntry[]>(liveStories);
  const onUpdateConfig = (next: SiteConfig) => { void updateShared(next,publishingKey).catch(()=>{}); };
  const onClose = () => { if(!publishingKey){closeAdmin();return;} void onFlushConfig(publishingKey).then(closeAdmin).catch(()=>{}); };
  const [migrationBusy,setMigrationBusy]=useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [pinBusy, setPinBusy] = useState(false);
  const [rememberDevice, setRememberDevice] = useState(true);
  const unlockAdmin = async (pin: string) => {
    if (!pin.trim()) return;
    setPinBusy(true);
    setPinError('');
    try {
      const remoteStories = await readServerStories(pin.trim());
      setServerStories(remoteStories);
      setPublishingKey(pin.trim());
      try { await onServerStoriesChanged(); } catch { /* Authenticated server list is already loaded below. */ }
      saveAdminKey(pin.trim(), rememberDevice);
      setPinInput('');
    } catch {
      setPinError('Invalid admin PIN or server unavailable.');
      forgetAdminKey();
    } finally {
      setPinBusy(false);
    }
  };
  const lockAdmin = () => {
    forgetAdminKey();
    setPublishingKey('');
    setPinInput('');
    setPinError('');
  };
  useEffect(() => {
    if (!open) return;
    if (publishingKey) {
      let active = true;
      void readServerStories(publishingKey).then(remote => { if (active) setServerStories(remote); }).catch(() => {});
      return () => { active = false; };
    }
    const saved = readAdminKey();
    if (saved) void unlockAdmin(saved);
  }, [open, publishingKey]);
  const [publishingSettingsOpen, setPublishingSettingsOpen] = useState(false);
  const [serverBusy, setServerBusy] = useState(false);

  // Local editable form state for a story's paragraphs & tags
  const [tagsDraft, setTagsDraft] = useState('');
  const [paragraphsDraft, setParagraphsDraft] = useState('');
  const [technicalDraft,setTechnicalDraft]=useState('');
  const [inlineBusy,setInlineBusy]=useState(false);
  const [galleryBusy,setGalleryBusy]=useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (editingStory) {
          setEditingStory(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, editingStory, onClose]);

  if (!open) return null;

  if (!publishingKey) return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" role="dialog" aria-modal="true" aria-labelledby="admin-pin-title" onClick={onClose}>
      <form className="w-full max-w-sm rounded-xl border border-[#262B36] bg-[#0D1117] text-[#E8DFC8] p-6 space-y-4" onClick={event => event.stopPropagation()} onSubmit={event => { event.preventDefault(); if (!pinBusy) void unlockAdmin(pinInput); }}>
        <h2 id="admin-pin-title" className="font-display text-2xl font-semibold">Site Admin</h2>
        <label className="block text-sm space-y-2">
          <span>Admin PIN</span>
          <input autoFocus type="password" inputMode="numeric" autoComplete="current-password" value={pinInput} onChange={event => setPinInput(event.target.value)} required className="w-full rounded-md border border-[#2D3340] bg-[#080808] px-3 py-3" />
        </label>
        <label className="flex items-start gap-2.5 text-xs text-[#9E9482] cursor-pointer">
          <input type="checkbox" checked={rememberDevice} onChange={event => setRememberDevice(event.target.checked)} className="mt-0.5 h-4 w-4 accent-[#C4A35A] cursor-pointer" />
          <span>Keep me signed in on this device for {adminRememberDays} days. Use <strong className="font-medium text-[#E8DFC8]">Lock</strong> inside the admin to end it early.</span>
        </label>
        {pinError && <p role="alert" className="text-sm text-[#FF6678]">{pinError}</p>}
        <div className="flex justify-end gap-3">
          <button type="button" onClick={onClose} className="px-4 py-2 text-sm">Cancel</button>
          <button type="submit" disabled={pinBusy} className="rounded-md bg-[#C4A35A] px-5 py-2 text-sm font-semibold text-[#080808] disabled:opacity-50">{pinBusy ? 'Checking…' : 'Unlock admin'}</button>
        </div>
      </form>
    </div>
  );


  const browserIds = new Set(config.stories.map(story => story.id));
  const publishedIds = new Set(liveStories.map(story => story.id));
  const serverIds = new Set(serverStories.map(story => story.id));
  // Neon is the source of truth for any story with a server record. Browser defaults
  // are only fallbacks for stories that have never been saved to the server.
  const stories = [...serverStories, ...config.stories.filter(story => !serverIds.has(story.id))];
  const notify = (msg: string) => {
    setStatusMessage(msg);
    window.setTimeout(() => setStatusMessage(''), 2400);
  };

  const exportRelease = async () => {
    setExporting(true);
    setExportError('');
    try {
      await exportStoryRelease(config.stories);
      notify('Release exported.');
    } catch (error) {
      setExportError(error instanceof Error ? error.message : 'Could not export the release.');
    } finally {
      setExporting(false);
    }
  };

  const runServerAction = async (operation: () => Promise<void>) => {
    setExportError('');
    setServerBusy(true);
    try {
      await operation();
    } catch (error) {
      setExportError(error instanceof Error ? error.message : 'Could not reach the story server.');
    } finally {
      setServerBusy(false);
    }
  };

  const loadServerDrafts = () => runServerAction(async () => {
    const drafts = await readServerStories(publishingKey.trim());
    setServerStories(drafts);
    const existing = new Set(config.stories.map(story => story.id));
    const bundled = new Map(DEFAULT_SITE_CONFIG.stories.map(story => [story.id, story]));
    const remote = new Map(drafts.map(story => [story.id, story]));
    const untouched = config.stories.map(story => {
      const original = bundled.get(story.id);
      return original && JSON.stringify(story) === JSON.stringify(original) ? remote.get(story.id) ?? story : story;
    });
    onSaveStories([...untouched, ...drafts.filter(story => !existing.has(story.id))]);
    notify('Server drafts loaded. Browser edits were kept.');
  });

  const persistStory = (story: StoryEntry, action: StoryAction) => runServerAction(async () => {
    const updated = await writeServerStory(story, action, publishingKey.trim());
    setServerStories(current => [updated, ...current.filter(item => item.id !== updated.id)]);
    onSaveStories([updated, ...config.stories.filter(item => item.id !== updated.id)]);
    if (action !== 'draft') {
      try {
        await onServerStoriesChanged();
      } catch {
        setExportError('The server saved your change. Refresh the page to reload the public timeline.');
      }
    }
    notify(action === 'publish' ? 'Story published.' : action === 'unpublish' ? 'Story unpublished.' : 'Draft saved to Neon.');
  });

  const openStoryEditor = (story: StoryEntry | null) => {
    setMediaFile(undefined);
    if (story) {
      setEditingStory({ ...story, fieldNotes: story.fieldNotes.map((n) => ({ ...n })) });
      setTagsDraft(story.tags.join(', '));
      setParagraphsDraft(story.bodyMarkdown ?? story.paragraphs.join('\n\n'));
      setTechnicalDraft(story.technicalMarkdown ?? '');
      setIsNewStory(false);
    } else {
      const lastIssue = Math.max(0, ...stories.map(item => Number(item.issueNumber.match(/\d+/)?.[0] ?? 0)));
      const blank = createBlankStory(lastIssue + 1);
      setEditingStory(blank);
      setTagsDraft(blank.tags.join(', '));
      setParagraphsDraft('');
      setTechnicalDraft('');
      setIsNewStory(true);
    }
    setStoryError('');
  };

  const handleSaveStory = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editingStory || storyBusy || inlineBusy) return;
    const action = ((e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null)?.value;
    const publish = action === 'publish';
    if (publish && (!editingStory.title.trim() || !paragraphsDraft.trim())) {
      setStoryError('Add a title and story before publishing.');
      return;
    }
    const key = publishingKey.trim();
    if (publish && !key) {
      setStoryError('Close and reopen admin to unlock publishing.');
      return;
    }
    if (publish && mediaFile && mediaFile.size > 3_000_000) {
      setStoryError('This cover file is larger than 3 MB, so it cannot publish yet. Choose a smaller image or a short video up to 3 MB, or remove the cover. You can still save a draft on this device.');
      return;
    }
    setStoryError('');

    const paragraphs = paragraphsDraft
      .split(/\n\s*\n/)
      .map((p) => p.trim())
      .filter(Boolean);

    const tags = tagsDraft
      .split(',')
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean);

    const cleanNotes = editingStory.fieldNotes
      .map((n) => ({ label: n.label.trim(), detail: n.detail.trim() }))
      .filter((n) => n.label && n.detail);

    const wordCount = paragraphs.join(' ').split(/\s+/).filter(Boolean).length;

    const firstParagraph = paragraphs[0] ?? '';
    const autoSummary = firstParagraph.length <= 180
      ? firstParagraph
      : firstParagraph.slice(0, 177).replace(/\s+\S*$/, '') + '…';
    const finalized: StoryEntry = {
      ...editingStory,
      title: editingStory.title.trim(),
      highlightWord: editingStory.highlightWord?.trim() || undefined,
      summary: editingStory.summary.trim() || autoSummary,
      pullQuote: editingStory.pullQuote.trim(),
      tags: tags.length ? tags : ['field-note'],
      paragraphs,
      bodyMarkdown: paragraphsDraft.trim(),
      technicalMarkdown: technicalDraft.trim() || undefined,
      actionLinks: (editingStory.actionLinks ?? []).filter(l=>l.label.trim()&&l.url.trim()),
      fieldNotes: cleanNotes,
      readTime:
        editingStory.readTime.trim() || `${Math.max(2, Math.ceil(wordCount / 160))} min read`,
    };

    const storeStory = (story: StoryEntry) => onSaveStories(browserIds.has(story.id)
      ? config.stories.map(item => item.id === story.id ? story : item)
      : [story, ...config.stories]);

    setStoryBusy(true);
    try {
      if (mediaFile && finalized.media?.source.kind === 'file') {
        await saveStoryMedia(finalized.media.source.key, mediaFile);
      }
      storeStory(finalized);
      if (key) {
        const saved = await writeServerStory(finalized, publish ? 'publish' : 'draft', key);
        setServerStories(current => [saved, ...current.filter(item => item.id !== saved.id)]);
        storeStory(saved);
        if (publish) {
          try {
            await onServerStoriesChanged();
          } catch {
            setExportError('Story published. Refresh the page to reload the public timeline.');
          }
        }
      }
      setEditingStory(null);
      setMediaFile(undefined);
      notify(publish ? 'Story published.' : key ? 'Draft saved to Neon.' : 'Draft saved on this device.');
    } catch (error) {
      setStoryError(error instanceof Error ? error.message : 'Could not save this story. Please try again.');
    } finally {
      setStoryBusy(false);
    }
  };

  const handleDeleteStory = (id: string) => {
    onUpdateConfig({
      ...config,
      stories: config.stories.filter((s) => s.id !== id),
    });
    setConfirmDeleteId(null);
    notify('Browser draft removed.');
  };

  // Header nav link handlers
  const updateNavLink = (id: string, patch: Partial<NavLinkItem>) => {
    onUpdateConfig({
      ...config,
      header: {
        ...config.header,
        navLinks: config.header.navLinks.map((n) => (n.id === id ? { ...n, ...patch } : n)),
      },
    });
  };

  const addNavLink = () => {
    const newItem: NavLinkItem = {
      id: `nav-${Date.now()}`,
      label: 'New Link',
      href: '#timeline',
    };
    onUpdateConfig({
      ...config,
      header: { ...config.header, navLinks: [...config.header.navLinks, newItem] },
    });
  };

  const removeNavLink = (id: string) => {
    onUpdateConfig({
      ...config,
      header: {
        ...config.header,
        navLinks: config.header.navLinks.filter((n) => n.id !== id),
      },
    });
  };

  // Footer ourSites handlers
  const updateSiteLink = (id: string, patch: Partial<CustomSiteLink>) => {
    onUpdateConfig({
      ...config,
      footer: {
        ...config.footer,
        ourSites: config.footer.ourSites.map((s) => (s.id === id ? { ...s, ...patch } : s)),
      },
    });
  };

  const addSiteLink = () => {
    const nextSite: CustomSiteLink = {
      id: `site-${Date.now()}`,
      label: 'New Project Site',
      url: 'https://',
      description: 'Short description shown in footer',
    };
    onUpdateConfig({
      ...config,
      footer: {
        ...config.footer,
        ourSites: [...config.footer.ourSites, nextSite],
      },
    });
  };

  const removeSiteLink = (id: string) => {
    onUpdateConfig({
      ...config,
      footer: {
        ...config.footer,
        ourSites: config.footer.ourSites.filter((s) => s.id !== id),
      },
    });
  };

  const handleExportJson = () => {
    const json = JSON.stringify(config, null, 2);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'merqato-site-config.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    notify('Exported site configuration JSON.');
  };

  const handleImportJson = () => {
    try {
      const parsed = JSON.parse(importText) as SiteConfig;
      if (!parsed.header || !parsed.footer || !Array.isArray(parsed.stories)) {
        notify('Invalid config JSON structure.');
        return;
      }
      onUpdateConfig(parsed);
      setImportText('');
      notify('Imported configuration successfully.');
    } catch {
      notify('Could not parse JSON. Check syntax.');
    }
  };

  const handleResetAll = () => {
    onUpdateConfig(DEFAULT_SITE_CONFIG);
    setConfirmReset(false);
    setEditingStory(null);
    notify('Restored factory defaults.');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-xs p-2 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="backoffice-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl my-auto rounded-xl border border-[#262B36] bg-[#0D1117] text-[#E8DFC8] flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-3 border-b border-[#222732] text-sm" role="status">
          <span>{configSync}</span>
          <button type="button" className="ml-3 underline" onClick={()=>void onFlushConfig(publishingKey).catch(()=>{})}>Save pending changes</button>
          {needsMigration && <div className="mt-2 flex flex-wrap items-center gap-3"><span>Saved settings from this device are not yet on the server.</span><button type="button" disabled={migrationBusy} className="px-3 py-2 rounded bg-[#C4A35A] text-[#080808]" onClick={async()=>{setMigrationBusy(true);try{await onMigrateConfig(publishingKey)}catch{}finally{setMigrationBusy(false)}}}>Publish this device's existing settings</button></div>}
        </div>
        {/* Top Admin Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 border-b border-[#222732]">
          <div>
            <h2 id="backoffice-title" className="font-display text-2xl font-semibold text-[#E8DFC8]">
              Site Admin Backoffice
            </h2>
            <p className="text-xs text-[#9E9482]">
              Edit, add, or delete timeline stories, header clocks &amp; links, social URLs, footer sites, and disclaimers. Settings are shared through Neon. Tech Stack changes apply when you press Save Changes.
            </p>
          </div>

          <div className="flex items-center gap-3">
            {statusMessage && (
              <span className="inline-flex items-center gap-1.5 text-xs text-[#C4A35A] font-medium">
                <Check className="w-3.5 h-3.5" />
                <span>{statusMessage}</span>
              </span>
            )}
            <button
              type="button"
              onClick={lockAdmin}
              title="Sign out of the admin on this device"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border border-[#2D3340] hover:bg-[#161C26] cursor-pointer"
            >
              <Lock className="w-4 h-4" />
              <span>Lock</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border border-[#2D3340] hover:bg-[#161C26] cursor-pointer"
            >
              <X className="w-4 h-4" />
              <span>Close</span>
            </button>
          </div>
        </div>

        {/* Admin Section Tabs */}
        <div className="px-6 pt-3 border-b border-[#222732] bg-[#0A0D12] flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'today', label: 'Daily Note' },
              { id: 'stories', label: `Stories (${stories.length})` },
              { id: 'tools', label: 'Tools & Solutions' },
              { id: 'stack', label: 'Tech Stack & Logos' },
              { id: 'gallery', label: `Gallery (${config.gallery.images.length})` },
              { id: 'header', label: 'Header & Clocks' },
              { id: 'footer', label: 'Footer, Socials & Sites' },
              { id: 'backup', label: 'Export / Reset' },
            ] as { id: AdminTab; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id);
                setEditingStory(null);
              }}
              className={`px-3.5 py-2 text-xs font-medium rounded-t-md border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === tab.id
                  ? 'border-[#C4A35A] text-[#C4A35A] bg-[#0D1117]'
                  : 'border-transparent text-[#9E9482] hover:text-[#E8DFC8]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Admin Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* TAB 0: DAILY NOTE — short first-person entry shown under the header */}
          <div className={activeTab === 'today' ? undefined : 'hidden'}>
            <DailyNoteAdminTab
              adminKey={publishingKey}
              onNotify={notify}
              onStoryChanged={async () => {
                try {
                  const remote = await readServerStories(publishingKey);
                  setServerStories(remote);
                  await onServerStoriesChanged();
                } catch { /* saved; the list reloads next time the admin opens */ }
              }}
            />
          </div>

          {/* TAB 1: STORIES & TIMELINE */}
          {activeTab === 'stories' && !editingStory && (
            <div className="space-y-6">
              <div className="flex items-center justify-between gap-4">
                <h3 className="font-display text-xl font-semibold text-[#E8DFC8]">
                  Stories
                </h3>
                <button
                  type="button"
                  onClick={() => openStoryEditor(null)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md bg-[#C4A35A] text-[#080808] hover:bg-[#D2B36D] cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>New story</span>
                </button>
              </div>

              <div className="divide-y divide-[#1E232E] border border-[#222732] rounded-lg overflow-hidden bg-[#080808]">
                {stories.length === 0 ? (
                  <div className="p-8 text-center text-sm text-[#9E9482]">
                    No stories yet. Choose “New story” to start a draft.
                  </div>
                ) : (
                  stories.map((story) => (
                    <div
                      key={story.id}
                      className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="min-w-0">
                        <p className="font-display text-lg font-semibold text-[#E8DFC8] truncate">
                          {story.title || 'Untitled draft'}
                        </p>
                        <p className="mt-1 text-xs text-[#9E9482]">
                          {publishedIds.has(story.id) ? 'Published' : 'Draft'} · {story.dateLabel}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        <button
                          type="button"
                          onClick={() => openStoryEditor(story)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-[#2D3340] hover:border-[#C4A35A] text-[#E8DFC8] cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5 text-[#C4A35A]" />
                          <span>Edit</span>
                        </button>

                        <label className="flex min-h-10 items-center gap-2 text-xs">
                          <input type="checkbox" checked={publishedIds.has(story.id)}
                            disabled={serverBusy}
                            onChange={event => {
                              if (!publishingKey.trim()) {
                                setPublishingSettingsOpen(true);
                                setExportError('Close and reopen admin to unlock publishing.');
                                return;
                              }
                              const visible = event.target.checked;
                              const published = liveStories.find(item => item.id === story.id);
                              void persistStory({ ...(visible ? story : published ?? story), visible }, visible ? 'publish' : 'unpublish');
                            }} />
                          Show on website
                        </label>
                        {browserIds.has(story.id) && !publishedIds.has(story.id) && (confirmDeleteId === story.id ? (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleDeleteStory(story.id)}
                              className="px-2.5 py-1.5 text-xs font-medium rounded-md bg-[#D6001C] text-white cursor-pointer"
                            >
                              Confirm Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2.5 py-1.5 text-xs font-medium rounded-md border border-[#2D3340] text-[#B8AE99] cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(story.id)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-[#2D3340] hover:border-[#D6001C] text-[#B8AE99] hover:text-[#D6001C] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete draft</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  ))
                )}
              </div>
              {exportError && <p role="alert" className="text-sm text-[#FF6678]">{exportError}</p>}
              <details open={publishingSettingsOpen} onToggle={event => setPublishingSettingsOpen(event.currentTarget.open)} className="space-y-3 rounded-md border border-[#2D3340] p-4">
                <summary className="cursor-pointer text-sm">Publishing settings</summary>
                <div className="flex flex-wrap gap-3">
                  <button type="button" disabled={!publishingKey.trim() || serverBusy} onClick={loadServerDrafts} className="rounded-md border border-[#2D3340] px-3 py-2 text-sm disabled:opacity-50">Load saved drafts</button>
                  <button type="button" onClick={onPreviewStories} className="rounded-md border border-[#2D3340] px-3 py-2 text-sm">Preview selected stories</button>
                  <button type="button" disabled={exporting} onClick={exportRelease} className="rounded-md border border-[#2D3340] px-3 py-2 text-sm disabled:opacity-50">
                    {exporting ? 'Preparing export…' : 'Export stories'}
                  </button>
                </div>
                {/* Timeline Heading Settings */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-lg border border-[#222732] bg-[#080808]">
                  <div>
                    <label className="block text-xs text-[#9E9482] mb-1">Timeline Kicker</label>
                    <input
                      type="text"
                      value={config.timeline.kicker}
                      onChange={(e) =>
                        onUpdateConfig({
                          ...config,
                          timeline: { ...config.timeline, kicker: e.target.value },
                        })
                      }
                      className="w-full rounded-md border border-[#262B36] bg-[#0D1117] px-3 py-2 text-sm text-[#E8DFC8] focus:outline-none focus:border-[#C4A35A]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#9E9482] mb-1">Timeline Heading</label>
                    <input
                      type="text"
                      value={config.timeline.heading}
                      onChange={(e) =>
                        onUpdateConfig({
                          ...config,
                          timeline: { ...config.timeline, heading: e.target.value },
                        })
                      }
                      className="w-full rounded-md border border-[#262B36] bg-[#0D1117] px-3 py-2 text-sm text-[#E8DFC8] focus:outline-none focus:border-[#C4A35A]"
                    />
                  </div>
                </div>
              </details>
            </div>
          )}

          {/* STORY EDITOR FORM */}
          {activeTab === 'stories' && editingStory && (
            <form onSubmit={handleSaveStory} className="space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-[#222732]">
                <h3 className="font-display text-2xl font-semibold text-[#C4A35A]">
                  {isNewStory ? 'New story' : `Editing ${editingStory.issueNumber}`}
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingStory(null)}
                  className="text-xs text-[#9E9482] hover:text-[#E8DFC8] cursor-pointer"
                >
                  ← Stories
                </button>
              </div>

              <div>
                <label htmlFor="story-title" className="block text-xs text-[#9E9482] mb-1">Title</label>
                <input
                  id="story-title"
                  type="text"
                  value={editingStory.title}
                  onChange={(e) =>
                    setEditingStory({ ...editingStory, title: e.target.value })
                  }
                  placeholder="Give your story a title"
                  className="w-full rounded-md border border-[#262B36] bg-[#080808] px-3 py-2 text-sm text-[#E8DFC8]"
                />
              </div>
              <StoryBodyEditor value={paragraphsDraft} onChange={setParagraphsDraft} adminKey={publishingKey} label="Story" onBusy={setInlineBusy} hint="For everyday readers: story, headings, screenshots, comparison tables, and video links. Keep commands and settings in Technical notes below."/>
              <details className="rounded-md border border-[#262B36] p-3" open={technicalDraft ? true : undefined}>
                <summary className="cursor-pointer font-medium text-sm">Technical &amp; Developer Notes (optional)</summary>
                <div className="mt-4"><StoryBodyEditor value={technicalDraft} onChange={setTechnicalDraft} adminKey={publishingKey} label="Technical instructions" optional onBusy={setInlineBusy} hint="For techy readers: put each command in its own code block — it gets a Copy button on the public page. Use a table for settings/variables. Placeholder values only, never real passwords or keys."/></div>
              </details>
              <div className="space-y-2 border border-[#262B36] rounded-md p-3">
                <div className="flex flex-wrap justify-between gap-2"><label className="text-sm">Prominent links (optional)</label><button type="button" className="text-xs text-[#C4A35A]" disabled={(editingStory.actionLinks??[]).length>=12} onClick={()=>setEditingStory({...editingStory,actionLinks:[...(editingStory.actionLinks??[]),{label:'',url:''}]})}>+ Add link</button></div>
                <p className="text-xs text-[#9E9482]">Examples: Try the tool, View source, Visit the resort, Download guide.</p>
                {(editingStory.actionLinks??[]).map((link,i)=><div key={i} className="flex flex-wrap gap-2"><input aria-label="Link label" placeholder="Try the tool" value={link.label} className="min-w-0 flex-1 rounded border border-[#262B36] bg-[#080808] p-2 text-sm" onChange={e=>setEditingStory({...editingStory,actionLinks:editingStory.actionLinks!.map((l,j)=>j===i?{...l,label:e.target.value}:l)})}/><input aria-label="Link URL" placeholder="https://..." value={link.url} className="min-w-0 flex-[2] rounded border border-[#262B36] bg-[#080808] p-2 text-sm" onChange={e=>setEditingStory({...editingStory,actionLinks:editingStory.actionLinks!.map((l,j)=>j===i?{...l,url:e.target.value}:l)})}/><button type="button" aria-label="Remove link" onClick={()=>setEditingStory({...editingStory,actionLinks:editingStory.actionLinks!.filter((_,j)=>i!==j)})}>×</button></div>)}
              </div>

              <div className="space-y-3">
                <label className="block text-sm">Cover image or video (optional)
                  <span className="block text-xs text-[#9E9482] mt-1">Short video (MP4/WebM) or image. Publishing allows up to 3 MB — larger files can save as a device-only draft but will not publish.</span>
                  <input type="file" accept={Object.keys(STORY_MEDIA_TYPES).join(',')} className="mt-2 block max-w-full text-sm"
                    onChange={event => {
                      const file = event.currentTarget.files?.[0];
                      event.currentTarget.value = '';
                      if (!file) return;
                      try {
                        const media = describeStoryFile(file);
                        setEditingStory({ ...editingStory, media });
                        setMediaFile(file);
                        setStoryError('');
                      } catch (error) {
                        setStoryError(error instanceof Error ? error.message : 'Could not open this file.');
                      }
                    }} />
                </label>
                {editingStory.media && (
                  <>
                    <StoryMedia media={editingStory.media} file={mediaFile} className="max-h-52 max-w-full object-contain" />
                    <label className="block text-sm">Media description
                      <input type="text" value={editingStory.media.alt}
                        onChange={e => setEditingStory({ ...editingStory, media: { ...editingStory.media!, alt: e.target.value } })}
                        className="mt-1 w-full rounded-md border border-[#262B36] bg-[#080808] px-3 py-2" />
                    </label>
                    <button type="button" onClick={() => {
                      setEditingStory({ ...editingStory, media: undefined });
                      setMediaFile(undefined);
                    }} className="text-sm underline">Remove media</button>
                  </>
                )}
              </div>

              <div className="space-y-3 rounded-md border border-[#262B36] p-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="text-sm">Story photos (optional)</span>
                  <span className="text-xs text-[#9E9482]">
                    {(editingStory.gallery ?? []).length} of 8
                  </span>
                </div>
                <p className="text-xs text-[#9E9482]">
                  Extra photographs for this story. Each one is resized and converted to WebP in
                  your browser, then shown as a gallery after the story text. Readers can click any
                  photo to view it full size. The cover image above stays the lead picture.
                </p>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  disabled={galleryBusy || (editingStory.gallery ?? []).length >= 8}
                  className="block max-w-full text-sm disabled:opacity-50"
                  onChange={async (event) => {
                    const files = Array.from(event.currentTarget.files ?? []);
                    event.currentTarget.value = '';
                    if (!files.length) return;
                    const room = 8 - (editingStory.gallery ?? []).length;
                    const chosen = files.slice(0, room);
                    const skipped = files.length - chosen.length;
                    setGalleryBusy(true);
                    setStoryError('');
                    const added: StoryMediaType[] = [];
                    const failed: string[] = [];
                    try {
                      for (const file of chosen) {
                        try {
                          const url = await uploadInline(file, publishingKey);
                          const alt = file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim();
                          added.push({
                            kind: 'image',
                            alt: alt || 'Story photograph',
                            source: { kind: 'url', url },
                          });
                        } catch (error) {
                          failed.push(
                            file.name + ': ' +
                              (error instanceof Error ? error.message : 'unsupported image'),
                          );
                        }
                      }
                    } finally {
                      setGalleryBusy(false);
                    }
                    if (added.length) {
                      setEditingStory((current) =>
                        current
                          ? { ...current, gallery: [...(current.gallery ?? []), ...added] }
                          : current,
                      );
                    }
                    const messages = [];
                    if (failed.length) messages.push('Could not add ' + failed.join('; '));
                    if (skipped > 0) messages.push('Only 8 photos per story — ' + skipped + ' skipped.');
                    if (messages.length) setStoryError(messages.join(' '));
                  }}
                />
                {galleryBusy && <p className="text-xs text-[#C4A35A]">Optimising photos…</p>}
                {(editingStory.gallery ?? []).length > 0 && (
                  <ul className="grid gap-3 sm:grid-cols-2">
                    {(editingStory.gallery ?? []).map((photo, index, all) => (
                      <li
                        key={photo.source.kind === 'url' ? photo.source.url : `photo-${index}`}
                        className="rounded border border-[#262B36] p-2"
                      >
                        <StoryMedia media={photo} className="max-h-40 w-full object-contain" />
                        <label className="mt-2 block text-xs text-[#9E9482]">
                          Description for screen readers
                          <input
                            type="text"
                            value={photo.alt}
                            onChange={(event) =>
                              setEditingStory((current) =>
                                current
                                  ? {
                                      ...current,
                                      gallery: (current.gallery ?? []).map((item, itemIndex) =>
                                        itemIndex === index
                                          ? { ...item, alt: event.target.value }
                                          : item,
                                      ),
                                    }
                                  : current,
                              )
                            }
                            className="mt-1 w-full rounded border border-[#262B36] bg-[#080808] px-2 py-1 text-sm text-[#E8DFC8]"
                          />
                        </label>
                        <div className="mt-2 flex items-center justify-between gap-2 text-xs">
                          <div className="flex gap-3">
                            <button
                              type="button"
                              disabled={index === 0}
                              onClick={() =>
                                setEditingStory((current) => {
                                  if (!current) return current;
                                  const gallery = [...(current.gallery ?? [])];
                                  [gallery[index - 1], gallery[index]] = [gallery[index], gallery[index - 1]];
                                  return { ...current, gallery };
                                })
                              }
                              className="disabled:opacity-30"
                            >
                              ← Earlier
                            </button>
                            <button
                              type="button"
                              disabled={index === all.length - 1}
                              onClick={() =>
                                setEditingStory((current) => {
                                  if (!current) return current;
                                  const gallery = [...(current.gallery ?? [])];
                                  [gallery[index + 1], gallery[index]] = [gallery[index], gallery[index + 1]];
                                  return { ...current, gallery };
                                })
                              }
                              className="disabled:opacity-30"
                            >
                              Later →
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setEditingStory((current) =>
                                current
                                  ? {
                                      ...current,
                                      gallery: (current.gallery ?? []).filter(
                                        (_, itemIndex) => itemIndex !== index,
                                      ),
                                    }
                                  : current,
                              )
                            }
                            className="underline"
                          >
                            Remove
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <details className="space-y-4 rounded-md border border-[#2D3340] p-4">
                <summary className="cursor-pointer text-sm">More story options</summary>
                <div>
                  <label className="block text-xs text-[#9E9482] mb-1">Summary (optional)</label>
                  <textarea
                    rows={2}
                    placeholder="Leave blank to use the opening of your story"
                    value={editingStory.summary}
                    onChange={(e) =>
                      setEditingStory({ ...editingStory, summary: e.target.value })
                    }
                    className="w-full rounded-md border border-[#262B36] bg-[#080808] px-3 py-2 text-sm text-[#E8DFC8]"
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <label className="block text-xs text-[#9E9482]">Issue number
                    <input type="text" value={editingStory.issueNumber}
                      onChange={event => setEditingStory({ ...editingStory, issueNumber: event.target.value })}
                      className="mt-1 block w-full rounded-md border border-[#262B36] bg-[#080808] px-3 py-2 text-sm text-[#E8DFC8]" />
                  </label>
                  <label className="block text-xs text-[#9E9482]">Story date
                    <input type="date" value={editingStory.isoDate}
                      onChange={event => {
                        const isoDate = event.target.value;
                        if (isoDate) setEditingStory({ ...editingStory, isoDate, dateLabel: formatStoryDate(isoDate) });
                      }}
                      className="mt-1 block w-full rounded-md border border-[#262B36] bg-[#080808] px-3 py-2 text-sm text-[#E8DFC8]" />
                  </label>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs text-[#9E9482] mb-1">Category</label>
                    <select
                      value={editingStory.category}
                      onChange={(e) =>
                        setEditingStory({
                          ...editingStory,
                          category: e.target.value as StoryCategory,
                        })
                      }
                      className="w-full rounded-md border border-[#262B36] bg-[#080808] px-3 py-2 text-sm text-[#E8DFC8]"
                    >
                      <option value="now-data-models">{CATEGORY_LABELS['now-data-models']}</option>
                      <option value="merqato-platform">{CATEGORY_LABELS['merqato-platform']}</option>
                      <option value="solar-offgrid">{CATEGORY_LABELS['solar-offgrid']}</option>
                      <option value="permitting-lgu">{CATEGORY_LABELS['permitting-lgu']}</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-[#9E9482] mb-1">Era</label>
                    <select
                      value={editingStory.era}
                      onChange={(e) =>
                        setEditingStory({
                          ...editingStory,
                          era: e.target.value as StoryEntry['era'],
                        })
                      }
                      className="w-full rounded-md border border-[#262B36] bg-[#080808] px-3 py-2 text-sm text-[#E8DFC8]"
                    >
                      <option value="Now">Now</option>
                      <option value="Platform">Platform</option>
                      <option value="Field Build">Field Build</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-[#9E9482] mb-1">Default illustration</label>
                    <select
                      value={editingStory.illustration}
                      onChange={(e) =>
                        setEditingStory({
                          ...editingStory,
                          illustration: e.target.value as IllustrationKey,
                        })
                      }
                      className="w-full rounded-md border border-[#262B36] bg-[#080808] px-3 py-2 text-sm text-[#E8DFC8]"
                    >
                      {ILLUSTRATION_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs text-[#9E9482] mb-1">Location</label>
                    <input
                      type="text"
                      value={editingStory.location}
                      onChange={(e) =>
                        setEditingStory({ ...editingStory, location: e.target.value })
                      }
                      className="w-full rounded-md border border-[#262B36] bg-[#080808] px-3 py-2 text-sm text-[#E8DFC8]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#9E9482] mb-1">Read Time</label>
                    <input
                      type="text"
                      value={editingStory.readTime}
                      onChange={(e) =>
                        setEditingStory({ ...editingStory, readTime: e.target.value })
                      }
                      className="w-full rounded-md border border-[#262B36] bg-[#080808] px-3 py-2 text-sm text-[#E8DFC8]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#9E9482] mb-1">Tags (comma separated)</label>
                    <input
                      type="text"
                      value={tagsDraft}
                      onChange={(e) => setTagsDraft(e.target.value)}
                      className="w-full rounded-md border border-[#262B36] bg-[#080808] px-3 py-2 text-sm text-[#E8DFC8]"
                    />
                  </div>
                </div>

                  <div>
                    <label className="block text-xs text-[#9E9482] mb-1">
                      Title accent phrase
                    </label>
                    <input
                      type="text"
                      value={editingStory.highlightWord || ''}
                      onChange={(e) =>
                        setEditingStory({ ...editingStory, highlightWord: e.target.value })
                      }
                      placeholder="Optional phrase to highlight in red"
                      className="w-full rounded-md border border-[#262B36] bg-[#080808] px-3 py-2 text-sm text-[#E8DFC8]"
                    />
                  </div>
                <div className="flex flex-wrap gap-4 text-sm">
                  <label className="inline-flex min-h-10 items-center gap-2">
                    <input type="checkbox" checked={editingStory.visible !== false} onChange={e => setEditingStory({ ...editingStory, visible: e.target.checked })} />
                    Show in preview (not public visibility)
                  </label>
                  <label className="inline-flex min-h-10 items-center gap-2">
                    <input type="checkbox" checked={editingStory.featured ?? false} onChange={e => setEditingStory({ ...editingStory, featured: e.target.checked })} />
                    Featured
                  </label>
                </div>
                <div>
                  <label className="block text-xs text-[#9E9482] mb-1">Pull Quote</label>
                  <input
                    type="text"
                    value={editingStory.pullQuote}
                    onChange={(e) =>
                      setEditingStory({ ...editingStory, pullQuote: e.target.value })
                    }
                    className="w-full rounded-md border border-[#262B36] bg-[#080808] px-3 py-2 text-sm text-[#E8DFC8]"
                  />
                </div>

                {/* Field Notes Takeaways */}
                <div className="space-y-2 pt-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs text-[#9E9482]">Operational Takeaways</label>
                    <button
                      type="button"
                      onClick={() =>
                        setEditingStory({
                          ...editingStory,
                          fieldNotes: [...editingStory.fieldNotes, { label: '', detail: '' }],
                        })
                      }
                      className="text-xs text-[#C4A35A] hover:underline cursor-pointer"
                    >
                      + Add Row
                    </button>
                  </div>
                  {editingStory.fieldNotes.map((note, idx) => (
                    <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                      <input
                        type="text"
                        placeholder="Label"
                        value={note.label}
                        onChange={(e) => {
                          const next = [...editingStory.fieldNotes];
                          next[idx] = { ...next[idx], label: e.target.value };
                          setEditingStory({ ...editingStory, fieldNotes: next });
                        }}
                        className="sm:col-span-4 rounded-md border border-[#262B36] bg-[#080808] px-3 py-1.5 text-xs text-[#E8DFC8]"
                      />
                      <input
                        type="text"
                        placeholder="Detail"
                        value={note.detail}
                        onChange={(e) => {
                          const next = [...editingStory.fieldNotes];
                          next[idx] = { ...next[idx], detail: e.target.value };
                          setEditingStory({ ...editingStory, fieldNotes: next });
                        }}
                        className="sm:col-span-7 rounded-md border border-[#262B36] bg-[#080808] px-3 py-1.5 text-xs text-[#E8DFC8]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const next = editingStory.fieldNotes.filter((_, i) => i !== idx);
                          setEditingStory({ ...editingStory, fieldNotes: next });
                        }}
                        className="sm:col-span-1 text-xs text-[#9E9482] hover:text-[#D6001C] cursor-pointer"
                        aria-label="Remove row"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>

              </details>
              {storyError && (
                <div role="alert" className="rounded-md border border-[#D6001C]/60 bg-[#D6001C]/15 px-3 py-2 text-xs text-[#F5EFE2]">
                  {storyError}
                </div>
              )}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#222732] pt-4">
                <p className="text-xs text-[#9E9482]">
                  {publishingKey.trim() ? 'Drafts are saved privately in Neon.' : 'Save draft keeps a copy on this device.'}
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  <button type="submit" value="draft" disabled={storyBusy || inlineBusy}
                    className="rounded-md border border-[#2D3340] px-4 py-2 text-sm disabled:opacity-50">
                    Save draft
                  </button>
                  <button type="submit" value="publish" disabled={storyBusy || inlineBusy}
                    className="rounded-md bg-[#C4A35A] px-5 py-2 text-sm font-semibold text-[#080808] disabled:opacity-50">
                    {storyBusy ? 'Saving…' : 'Publish'}
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* TAB 1b: TOOLS & BUSINESS SOLUTIONS REGISTRY */}
          {activeTab === 'tools' && (
            <ToolsAdminTab adminKey={publishingKey} onNotify={notify} />
          )}

          {/* TAB 2: HEADER & DIGITAL CLOCKS */}
          {activeTab === 'header' && (
            <div className="space-y-6">
              <div className="p-5 rounded-lg border border-[#222732] bg-[#080808] space-y-4">
                <h3 className="font-display text-xl font-semibold text-[#E8DFC8]">
                  Header Brand &amp; Contact
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-xs text-[#9E9482] mb-1">Brand Main Text</label>
                    <input
                      type="text"
                      value={config.header.brandMain}
                      onChange={(e) =>
                        onUpdateConfig({
                          ...config,
                          header: { ...config.header, brandMain: e.target.value },
                        })
                      }
                      className="w-full rounded-md border border-[#262B36] bg-[#0D1117] px-3 py-2 text-sm text-[#E8DFC8]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#9E9482] mb-1">Brand Accent Suffix</label>
                    <input
                      type="text"
                      value={config.header.brandAccent}
                      onChange={(e) =>
                        onUpdateConfig({
                          ...config,
                          header: { ...config.header, brandAccent: e.target.value },
                        })
                      }
                      className="w-full rounded-md border border-[#262B36] bg-[#0D1117] px-3 py-2 text-sm text-[#E8DFC8]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#9E9482] mb-1">Primary CTA Button</label>
                    <input
                      type="text"
                      value={config.header.ctaLabel}
                      onChange={(e) =>
                        onUpdateConfig({
                          ...config,
                          header: { ...config.header, ctaLabel: e.target.value },
                        })
                      }
                      className="w-full rounded-md border border-[#262B36] bg-[#0D1117] px-3 py-2 text-sm text-[#E8DFC8]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#9E9482] mb-1">Contact Email</label>
                    <input
                      type="email"
                      value={config.header.contactEmail}
                      onChange={(e) =>
                        onUpdateConfig({
                          ...config,
                          header: { ...config.header, contactEmail: e.target.value },
                        })
                      }
                      className="w-full rounded-md border border-[#262B36] bg-[#0D1117] px-3 py-2 text-sm text-[#E8DFC8]"
                    />
                  </div>
                </div>
              </div>

              {/* Header Navigation Links */}
              <div className="p-5 rounded-lg border border-[#222732] bg-[#080808] space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-xl font-semibold text-[#E8DFC8]">
                    Header Navigation Links
                  </h3>
                  <button
                    type="button"
                    onClick={addNavLink}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-[#C4A35A]/50 text-[#C4A35A] hover:bg-[#141820] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Nav Link</span>
                  </button>
                </div>

                <div className="space-y-2.5">
                  {config.header.navLinks.map((link) => (
                    <div key={link.id} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                      <input
                        type="text"
                        value={link.label}
                        onChange={(e) => updateNavLink(link.id, { label: e.target.value })}
                        placeholder="Label"
                        className="sm:col-span-5 rounded-md border border-[#262B36] bg-[#0D1117] px-3 py-2 text-sm text-[#E8DFC8]"
                      />
                      <input
                        type="text"
                        value={link.href}
                        onChange={(e) => updateNavLink(link.id, { href: e.target.value })}
                        placeholder="#section or https://..."
                        className="sm:col-span-6 rounded-md border border-[#262B36] bg-[#0D1117] px-3 py-2 text-sm font-mono text-[#E8DFC8]"
                      />
                      <button
                        type="button"
                        onClick={() => removeNavLink(link.id)}
                        className="sm:col-span-1 inline-flex justify-center p-2 text-[#9E9482] hover:text-[#D6001C] cursor-pointer"
                        aria-label="Delete nav link"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* World Digital Clock Settings */}
              <div className="p-5 rounded-lg border border-[#222732] bg-[#080808] space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h3 className="font-display text-xl font-semibold text-[#E8DFC8]">
                      Header Digital Clocks &amp; Dates
                    </h3>
                    <p className="text-xs text-[#9E9482]">
                      Uniformly displayed across mobile, tablet, and desktop.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-4 text-xs">
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={config.clock.enabled}
                        onChange={(e) =>
                          onUpdateConfig({
                            ...config,
                            clock: { ...config.clock, enabled: e.target.checked },
                          })
                        }
                        className="accent-[#C4A35A]"
                      />
                      <span>Show Clocks</span>
                    </label>
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={config.clock.hour12}
                        onChange={(e) =>
                          onUpdateConfig({
                            ...config,
                            clock: { ...config.clock, hour12: e.target.checked },
                          })
                        }
                        className="accent-[#C4A35A]"
                      />
                      <span>12-Hour Format</span>
                    </label>
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={config.clock.displaySeconds}
                        onChange={(e) =>
                          onUpdateConfig({
                            ...config,
                            clock: { ...config.clock, displaySeconds: e.target.checked },
                          })
                        }
                        className="accent-[#C4A35A]"
                      />
                      <span>Show Seconds</span>
                    </label>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {config.clock.zones.map((zone, idx) => (
                    <div
                      key={zone.id}
                      className="p-3 rounded-md border border-[#222732] bg-[#0D1117] space-y-2"
                    >
                      <label className="block text-[11px] text-[#9E9482]">
                        Display City Label #{idx + 1}
                      </label>
                      <input
                        type="text"
                        value={zone.label}
                        onChange={(e) => {
                          const nextZones = [...config.clock.zones];
                          nextZones[idx] = { ...nextZones[idx], label: e.target.value };
                          onUpdateConfig({
                            ...config,
                            clock: { ...config.clock, zones: nextZones },
                          });
                        }}
                        className="w-full rounded border border-[#262B36] bg-[#080808] px-2.5 py-1.5 text-xs text-[#E8DFC8]"
                      />
                      <label className="block text-[11px] text-[#9E9482]">IANA Time Zone</label>
                      <input
                        type="text"
                        value={zone.timeZone}
                        onChange={(e) => {
                          const nextZones = [...config.clock.zones];
                          nextZones[idx] = { ...nextZones[idx], timeZone: e.target.value };
                          onUpdateConfig({
                            ...config,
                            clock: { ...config.clock, zones: nextZones },
                          });
                        }}
                        className="w-full rounded border border-[#262B36] bg-[#080808] px-2.5 py-1.5 text-xs font-mono text-[#C4A35A]"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: FOOTER, SOCIAL MEDIA, OUR SITES & DISCLAIMERS */}
          {activeTab === 'footer' && (
            <div className="space-y-6">
              {/* Social Media Links */}
              <div className="p-5 rounded-lg border border-[#222732] bg-[#080808] space-y-4">
                <h3 className="font-display text-xl font-semibold text-[#E8DFC8]">
                  Social Media Links (LinkedIn · Forgejo · X.com)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {config.footer.socials.map((soc, idx) => (
                    <div
                      key={soc.id}
                      className="p-3.5 rounded-md border border-[#222732] bg-[#0D1117] space-y-2.5"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-sm font-medium text-[#E8DFC8]">
                          <SocialPlatformIcon platform={soc.platform} className="w-4 h-4 text-[#C4A35A]" />
                          <span>{soc.label}</span>
                        </div>
                        <label className="inline-flex items-center gap-1.5 text-xs text-[#9E9482] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={soc.enabled}
                            onChange={(e) => {
                              const next = [...config.footer.socials];
                              next[idx] = { ...next[idx], enabled: e.target.checked };
                              onUpdateConfig({
                                ...config,
                                footer: { ...config.footer, socials: next },
                              });
                            }}
                            className="accent-[#C4A35A]"
                          />
                          <span>Visible</span>
                        </label>
                      </div>
                      <input
                        type="url"
                        value={soc.url}
                        onChange={(e) => {
                          const next = [...config.footer.socials];
                          next[idx] = { ...next[idx], url: e.target.value };
                          onUpdateConfig({
                            ...config,
                            footer: { ...config.footer, socials: next },
                          });
                        }}
                        placeholder="https://..."
                        className="w-full rounded border border-[#262B36] bg-[#080808] px-3 py-1.5 text-xs font-mono text-[#E8DFC8]"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Our Sites in Footer */}
              <div className="p-5 rounded-lg border border-[#222732] bg-[#080808] space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-display text-xl font-semibold text-[#E8DFC8]">
                      Our Sites &amp; Properties (Footer URLs)
                    </h3>
                    <p className="text-xs text-[#9E9482]">
                      Add or edit your own domains, resort sites, or open-source portals in the footer.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={addSiteLink}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-[#C4A35A]/50 text-[#C4A35A] hover:bg-[#141820] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Site URL</span>
                  </button>
                </div>

                <div className="space-y-3">
                  {config.footer.ourSites.map((site) => (
                    <div
                      key={site.id}
                      className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center p-3 rounded-md border border-[#222732] bg-[#0D1117]"
                    >
                      <input
                        type="text"
                        value={site.label}
                        onChange={(e) => updateSiteLink(site.id, { label: e.target.value })}
                        placeholder="Site name"
                        className="sm:col-span-3 rounded border border-[#262B36] bg-[#080808] px-3 py-1.5 text-xs text-[#E8DFC8]"
                      />
                      <input
                        type="url"
                        value={site.url}
                        onChange={(e) => updateSiteLink(site.id, { url: e.target.value })}
                        placeholder="https://example.com"
                        className="sm:col-span-4 rounded border border-[#262B36] bg-[#080808] px-3 py-1.5 text-xs font-mono text-[#C4A35A]"
                      />
                      <input
                        type="text"
                        value={site.description}
                        onChange={(e) => updateSiteLink(site.id, { description: e.target.value })}
                        placeholder="Short description"
                        className="sm:col-span-4 rounded border border-[#262B36] bg-[#080808] px-3 py-1.5 text-xs text-[#E8DFC8]"
                      />
                      <button
                        type="button"
                        onClick={() => removeSiteLink(site.id)}
                        className="sm:col-span-1 inline-flex justify-center p-1.5 text-[#9E9482] hover:text-[#D6001C] cursor-pointer"
                        aria-label="Remove site"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Footer Bio, Copyright & Disclaimers */}
              <div className="p-5 rounded-lg border border-[#222732] bg-[#080808] space-y-4">
                <h3 className="font-display text-xl font-semibold text-[#E8DFC8]">
                  Footer Bio, Copyright &amp; Legal Disclaimers
                </h3>

                <div>
                  <label className="block text-xs text-[#9E9482] mb-1">Footer Bio / Summary</label>
                  <textarea
                    rows={2}
                    value={config.footer.tagline}
                    onChange={(e) =>
                      onUpdateConfig({
                        ...config,
                        footer: { ...config.footer, tagline: e.target.value },
                      })
                    }
                    className="w-full rounded-md border border-[#262B36] bg-[#0D1117] px-3 py-2 text-sm text-[#E8DFC8]"
                  />
                </div>

                <div>
                  <label className="block text-xs text-[#9E9482] mb-1">Copyright Line</label>
                  <input
                    type="text"
                    value={config.footer.copyrightText}
                    onChange={(e) =>
                      onUpdateConfig({
                        ...config,
                        footer: { ...config.footer, copyrightText: e.target.value },
                      })
                    }
                    className="w-full rounded-md border border-[#262B36] bg-[#0D1117] px-3 py-2 text-sm text-[#E8DFC8]"
                  />
                </div>

                <div>
                  <label className="block text-xs text-[#9E9482] mb-1">
                    Regulatory &amp; Field Disclaimer
                  </label>
                  <textarea
                    rows={3}
                    value={config.footer.regulatoryDisclaimer}
                    onChange={(e) =>
                      onUpdateConfig({
                        ...config,
                        footer: { ...config.footer, regulatoryDisclaimer: e.target.value },
                      })
                    }
                    className="w-full rounded-md border border-[#262B36] bg-[#0D1117] px-3 py-2 text-xs text-[#E8DFC8]"
                  />
                </div>

                <div>
                  <label className="block text-xs text-[#9E9482] mb-1">
                    Open-Source &amp; Zero-Telemetry Notice
                  </label>
                  <textarea
                    rows={2}
                    value={config.footer.privacyNotice}
                    onChange={(e) =>
                      onUpdateConfig({
                        ...config,
                        footer: { ...config.footer, privacyNotice: e.target.value },
                      })
                    }
                    className="w-full rounded-md border border-[#262B36] bg-[#0D1117] px-3 py-2 text-xs text-[#E8DFC8]"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB: TECH STACK & DEVICE LOGO UPLOADS (kept mounted so unsaved draft edits survive tab switches) */}
          <div className={activeTab === 'stack' ? undefined : 'hidden'}>
            <TechStackAdminTab
              techStack={config.techStack}
              onChange={(nextStack) => updateShared({ ...config, techStack: nextStack },publishingKey,true)}
              onNotify={notify}
            />
          </div>

          {/* TAB: GALLERY (kept mounted so unsaved draft edits survive tab switches) */}
          <div className={activeTab === 'gallery' ? undefined : 'hidden'}>
            <GalleryAdminTab
              adminKey={publishingKey}
              gallery={config.gallery}
              onChange={(nextGallery) => onUpdateConfig({ ...config, gallery: nextGallery })}
              onNotify={notify}
            />
          </div>

          {/* TAB 4: EXPORT / IMPORT / RESET */}
          {activeTab === 'backup' && (
            <div className="space-y-6">
              <div className="p-5 rounded-lg border border-[#222732] bg-[#080808] space-y-3">
                <h3 className="font-display text-xl font-semibold text-[#E8DFC8]">
                  Export Open-Source Site Configuration
                </h3>
                <p className="text-xs text-[#9E9482] leading-relaxed">
                  Download the site settings and story text as JSON. Device uploads stay in this browser. Export a story release to include visible stories and their uploaded media.
                </p>
                <button
                  type="button"
                  onClick={handleExportJson}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-md bg-[#C4A35A] text-[#080808] hover:bg-[#D2B36D] cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download merqato-site-config.json</span>
                </button>
              </div>

              <div className="p-5 rounded-lg border border-[#222732] bg-[#080808] space-y-3">
                <h3 className="font-display text-xl font-semibold text-[#E8DFC8]">
                  Import Configuration JSON
                </h3>
                <textarea
                  rows={5}
                  value={importText}
                  onChange={(e) => setImportText(e.target.value)}
                  placeholder="Paste exported merqato-site-config.json contents here..."
                  className="w-full rounded-md border border-[#262B36] bg-[#0D1117] p-3 text-xs font-mono text-[#E8DFC8]"
                />
                <button
                  type="button"
                  onClick={handleImportJson}
                  disabled={!importText.trim()}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-md border border-[#2D3340] text-[#E8DFC8] hover:border-[#C4A35A] disabled:opacity-40 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Restore From JSON</span>
                </button>
              </div>

              <div className="p-5 rounded-lg border border-[#D6001C]/40 bg-[#080808] flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="font-display text-xl font-semibold text-[#E8DFC8]">
                    Reset to Default Site Content
                  </h3>
                  <p className="text-xs text-[#9E9482]">
                    Reverts all stories, header links, footer sites, and disclaimers back to initial defaults.
                  </p>
                </div>

                {confirmReset ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleResetAll}
                      className="px-4 py-2 text-xs font-medium rounded-md bg-[#D6001C] text-white cursor-pointer"
                    >
                      Confirm Reset All
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="px-3 py-2 text-xs font-medium rounded-md border border-[#2D3340] cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-md border border-[#D6001C]/60 text-[#D6001C] hover:bg-[#D6001C]/15 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset Everything</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
