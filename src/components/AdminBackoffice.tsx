import { readServerStories, writeServerStory, type StoryAction } from '../data/storyBackend';
import { exportStoryRelease } from '../data/storyPublishing';
import { describeStoryFile, saveStoryMedia, STORY_MEDIA_TYPES } from '../data/storyMedia';
import { StoryMedia } from './StoryMedia';
import React, { useEffect, useState } from 'react';
import {
  Check,
  Download,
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
} from '../types/site';
import { SocialPlatformIcon } from './SocialIcons';
import { TechStackAdminTab } from './TechStackAdminTab';
import { GalleryAdminTab } from './GalleryAdminTab';

interface AdminBackofficeProps {
  open: boolean;
  config: SiteConfig;
  onUpdateConfig: (next: SiteConfig) => void;
  onClose: () => void;
  onPreviewStories: () => void;
  onSaveStories: (stories: StoryEntry[]) => void;
  onServerStoriesChanged: () => Promise<void>;
}

type AdminTab = 'stories' | 'stack' | 'gallery' | 'header' | 'footer' | 'backup';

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

function createBlankStory(nextNum: number): StoryEntry {
  const isoDate = new Date().toISOString().slice(0, 10);
  return {
    id: `story-${Date.now()}`,
    issueNumber: `N° ${String(nextNum).padStart(2, '0')}`,
    dateLabel: new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric' }).format(new Date()),
    visible: false,
    isoDate,
    location: 'Palawan Island',
    era: 'Now',
    category: 'now-data-models',
    tags: ['open-source', 'field-note'],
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
  onUpdateConfig,
  onClose,
  onPreviewStories,
  onSaveStories,
  onServerStoriesChanged,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>('stories');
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
  const [serverBusy, setServerBusy] = useState(false);

  // Local editable form state for a story's paragraphs & tags
  const [tagsDraft, setTagsDraft] = useState('');
  const [paragraphsDraft, setParagraphsDraft] = useState('');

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
    onSaveStories(config.stories.map(item => item.id === updated.id ? updated : item));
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
      setParagraphsDraft(story.paragraphs.join('\n\n'));
      setIsNewStory(false);
    } else {
      const blank = createBlankStory(config.stories.length + 1);
      setEditingStory(blank);
      setTagsDraft(blank.tags.join(', '));
      setParagraphsDraft('');
      setIsNewStory(true);
    }
    setStoryError('');
  };

  const handleSaveStory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStory || storyBusy) return;
    if (editingStory.visible !== false && (!editingStory.title.trim() || !editingStory.summary.trim() || !paragraphsDraft.trim())) {
      setStoryError('Add a title, summary, and body before marking this story visible.');
      return;
    }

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

    const finalized: StoryEntry = {
      ...editingStory,
      title: editingStory.title.trim(),
      highlightWord: editingStory.highlightWord?.trim() || undefined,
      summary: editingStory.summary.trim(),
      pullQuote: editingStory.pullQuote.trim(),
      tags: tags.length ? tags : ['field-note'],
      paragraphs,
      fieldNotes: cleanNotes,
      readTime:
        editingStory.readTime.trim() || `${Math.max(2, Math.ceil(wordCount / 160))} min read`,
    };

    const nextStories = isNewStory
      ? [finalized, ...config.stories]
      : config.stories.map((s) => (s.id === finalized.id ? finalized : s));

    setStoryBusy(true);
    try {
      if (mediaFile && finalized.media?.source.kind === 'file') {
        await saveStoryMedia(finalized.media.source.key, mediaFile);
      }
      onSaveStories(nextStories);
      setEditingStory(null);
      setMediaFile(undefined);
      notify('Saved in this browser.');
    } catch {
      setStoryError('Could not save this story. Check available browser storage and try again.');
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
    notify('Story removed from timeline.');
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
        {/* Top Admin Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 border-b border-[#222732]">
          <div>
            <h2 id="backoffice-title" className="font-display text-2xl font-semibold text-[#E8DFC8]">
              Site Admin Backoffice
            </h2>
            <p className="text-xs text-[#9E9482]">
              Edit, add, or delete timeline stories, header clocks &amp; links, social URLs, footer sites, and disclaimers. Changes persist automatically — Tech Stack changes apply when you press Save Changes.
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
              { id: 'stories', label: `Stories & Timeline (${config.stories.length})` },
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
          {/* TAB 1: STORIES & TIMELINE */}
          {activeTab === 'stories' && !editingStory && (
            <div className="space-y-6">
              <div className="space-y-3 rounded-md border border-[#2D3340] p-4">
                <p className="text-sm">Save your edits in this browser first. Enter the publishing key, then choose Publish on the story you want live. Save to Neon keeps a private draft; Preview uses the local visibility checkboxes.</p>
                <label className="block text-sm" htmlFor="story-publishing-key">Publishing key</label>
                <input id="story-publishing-key" type="password" autoComplete="off"
                  value={publishingKey} onChange={event => setPublishingKey(event.target.value)}
                  className="w-full max-w-md rounded-md border border-[#2D3340] bg-[#080808] px-3 py-2 text-sm" />
                <div className="flex flex-wrap gap-3">
                  <button type="button" disabled={!publishingKey.trim() || serverBusy} onClick={loadServerDrafts} className="rounded-md border border-[#2D3340] px-3 py-2 text-sm disabled:opacity-50">Load Neon drafts</button>
                  <button type="button" onClick={onPreviewStories} className="rounded-md border border-[#2D3340] px-3 py-2 text-sm">Preview checked stories</button>
                  <button type="button" disabled={exporting} onClick={exportRelease} className="rounded-md bg-[#C4A35A] px-3 py-2 text-sm font-medium text-[#080808] disabled:opacity-50">
                    {exporting ? 'Preparing release…' : 'Export publish package'}
                  </button>
                </div>
                {exportError && <p role="alert" className="text-sm text-[#FF6678]">{exportError}</p>}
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

              <div className="flex items-center justify-between gap-4">
                <h3 className="font-display text-xl font-semibold text-[#E8DFC8]">
                  Story drafts and published entries
                </h3>
                <button
                  type="button"
                  onClick={() => openStoryEditor(null)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md bg-[#C4A35A] text-[#080808] hover:bg-[#D2B36D] cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add New Story</span>
                </button>
              </div>

              <div className="divide-y divide-[#1E232E] border border-[#222732] rounded-lg overflow-hidden bg-[#080808]">
                {config.stories.length === 0 ? (
                  <div className="p-8 text-center text-sm text-[#9E9482]">
                    No stories yet. Choose “Add New Story” to start a draft.
                  </div>
                ) : (
                  config.stories.map((story) => (
                    <div
                      key={story.id}
                      className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-mono text-[#9E9482] tabular-nums">
                          {story.issueNumber} · {story.dateLabel} ({story.isoDate}) · {story.location}
                        </div>
                        <p className="mt-1 font-display text-lg font-semibold text-[#E8DFC8] truncate">
                          {story.title || "Untitled draft"}
                        </p>
                        <p className="text-xs text-[#9E9482] truncate mt-0.5">
                          {CATEGORY_LABELS[story.category]} · {story.tags.join(', ')}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        <label className="inline-flex min-h-10 items-center gap-2 text-sm">
                          <input type="checkbox" checked={story.visible !== false}
                            onChange={event => {
                              const visible = event.target.checked;
                              if (visible && (!story.title.trim() || !story.summary.trim() || !story.paragraphs.some(p => p.trim()))) {
                                setExportError('Complete the title, summary, and body before showing this story.');
                                return;
                              }
                              setExportError('');
                              try {
                                onSaveStories(config.stories.map(item => item.id === story.id ? { ...item, visible } : item));
                              } catch {
                                setExportError('Could not save visibility. Check available browser storage.');
                              }
                            }} />
                          Visible in preview
                        </label>
                        <button
                          type="button"
                          onClick={() => openStoryEditor(story)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-[#2D3340] hover:border-[#C4A35A] text-[#E8DFC8] cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5 text-[#C4A35A]" />
                          <span>Edit</span>
                        </button>

                        <div className="flex flex-wrap gap-2">
                          {([
                            ['draft', 'Save to Neon'], ['publish', 'Publish'], ['unpublish', 'Unpublish'],
                          ] as const).map(([action, label]) => (
                            <button key={action} type="button"
                              disabled={!publishingKey.trim() || serverBusy}
                              onClick={() => persistStory(story, action)}
                              className="rounded-md border border-[#2D3340] px-3 py-1.5 text-xs disabled:opacity-50">
                              {label}
                            </button>
                          ))}
                        </div>
                        {confirmDeleteId === story.id ? (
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
                            <span>Delete</span>
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* STORY EDITOR FORM */}
          {activeTab === 'stories' && editingStory && (
            <form onSubmit={handleSaveStory} className="space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-[#222732]">
                <h3 className="font-display text-2xl font-semibold text-[#C4A35A]">
                  {isNewStory ? 'Add New Story' : `Editing ${editingStory.issueNumber}`}
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingStory(null)}
                  className="text-xs text-[#9E9482] hover:text-[#E8DFC8] cursor-pointer"
                >
                  ← Back to Story List
                </button>
              </div>

              {storyError && (
                <div className="rounded-md border border-[#D6001C]/60 bg-[#D6001C]/15 px-3 py-2 text-xs text-[#F5EFE2]">
                  {storyError}
                </div>
              )}


              <div className="flex flex-wrap gap-4 text-sm">
                <label className="inline-flex min-h-10 items-center gap-2">
                  <input type="checkbox" checked={editingStory.visible !== false} onChange={e => setEditingStory({ ...editingStory, visible: e.target.checked })} />
                  Visible
                </label>
                <label className="inline-flex min-h-10 items-center gap-2">
                  <input type="checkbox" checked={editingStory.featured ?? false} onChange={e => setEditingStory({ ...editingStory, featured: e.target.checked })} />
                  Featured
                </label>
              </div>
              <div className="space-y-3">
                <label className="block text-sm">Story image or video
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

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs text-[#9E9482] mb-1">Issue N°</label>
                  <input
                    type="text"
                    value={editingStory.issueNumber}
                    onChange={(e) =>
                      setEditingStory({ ...editingStory, issueNumber: e.target.value })
                    }
                    className="w-full rounded-md border border-[#262B36] bg-[#080808] px-3 py-2 text-sm text-[#E8DFC8]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#9E9482] mb-1">Display Date</label>
                  <input
                    type="text"
                    value={editingStory.dateLabel}
                    onChange={(e) =>
                      setEditingStory({ ...editingStory, dateLabel: e.target.value })
                    }
                    className="w-full rounded-md border border-[#262B36] bg-[#080808] px-3 py-2 text-sm text-[#E8DFC8]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#9E9482] mb-1">Sort Date (YYYY-MM-DD)</label>
                  <input
                    type="date"
                    value={editingStory.isoDate}
                    onChange={(e) =>
                      setEditingStory({ ...editingStory, isoDate: e.target.value })
                    }
                    className="w-full rounded-md border border-[#262B36] bg-[#080808] px-3 py-2 text-sm text-[#E8DFC8]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-[#9E9482] mb-1">Headline</label>
                  <input
                    type="text"
                    value={editingStory.title}
                    onChange={(e) =>
                      setEditingStory({ ...editingStory, title: e.target.value })
                    }
                    placeholder="Story headline..."
                    className="w-full rounded-md border border-[#262B36] bg-[#080808] px-3 py-2 text-sm text-[#E8DFC8]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#9E9482] mb-1">
                    Crimson Highlight Phrase (optional)
                  </label>
                  <input
                    type="text"
                    value={editingStory.highlightWord || ''}
                    onChange={(e) =>
                      setEditingStory({ ...editingStory, highlightWord: e.target.value })
                    }
                    placeholder="Exact phrase inside headline to highlight red"
                    className="w-full rounded-md border border-[#262B36] bg-[#080808] px-3 py-2 text-sm text-[#E8DFC8]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs text-[#9E9482] mb-1">Category Track</label>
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
                  <label className="block text-xs text-[#9E9482] mb-1">Editorial Diagram</label>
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
                <label className="block text-xs text-[#9E9482] mb-1">Timeline Summary</label>
                <textarea
                  rows={2}
                  value={editingStory.summary}
                  onChange={(e) =>
                    setEditingStory({ ...editingStory, summary: e.target.value })
                  }
                  className="w-full rounded-md border border-[#262B36] bg-[#080808] px-3 py-2 text-sm text-[#E8DFC8]"
                />
              </div>

              <div>
                <label htmlFor="story-body" className="block text-xs text-[#9E9482] mb-1">
                  Story body · {paragraphsDraft.trim().split(/\s+/).filter(Boolean).length.toLocaleString()} words
                </label>
                <textarea
                  id="story-body"
                  rows={16}
                  value={paragraphsDraft}
                  onChange={(e) => setParagraphsDraft(e.target.value)}
                  className="w-full rounded-md border border-[#262B36] bg-[#080808] px-3 py-2 text-sm text-[#E8DFC8]"
                />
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

              <div className="pt-3 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setEditingStory(null)}
                  className="px-4 py-2 text-xs font-medium rounded-md border border-[#2D3340] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={storyBusy}
                  className="px-5 py-2 text-xs font-medium rounded-md bg-[#C4A35A] text-[#080808] hover:bg-[#D2B36D] cursor-pointer"
                >
                  {storyBusy ? "Saving…" : "Save Story"}
                </button>
              </div>
            </form>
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
                  Social Media Links (LinkedIn · GitHub · Forgejo · X.com)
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
              onChange={(nextStack) => onUpdateConfig({ ...config, techStack: nextStack })}
              onNotify={notify}
            />
          </div>

          {/* TAB: GALLERY (kept mounted so unsaved draft edits survive tab switches) */}
          <div className={activeTab === 'gallery' ? undefined : 'hidden'}>
            <GalleryAdminTab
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
