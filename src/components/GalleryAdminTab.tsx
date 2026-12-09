import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  ImagePlus,
  Link2,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { GalleryConfig, GalleryImage } from '../types/site';

interface GalleryAdminTabProps {
  gallery: GalleryConfig;
  onChange: (next: GalleryConfig) => void;
  onNotify: (msg: string) => void;
}

/**
 * Downscale uploaded journey photos for storage in the site config
 * (max 1600px, JPEG q0.82) so dozens of photos stay a sane size.
 * SVGs are kept as-is (crisp vectors).
 */
async function optimizePhotoFile(file: File): Promise<string> {
  if (file.type === 'image/svg+xml') {
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Failed to read SVG file'));
      reader.readAsDataURL(file);
    });
  }

  const rawUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.readAsDataURL(file);
  });

  return await new Promise<string>((resolve) => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 1600;
      const scale = Math.min(1, maxDim / Math.max(img.width || maxDim, img.height || maxDim));
      const targetW = Math.max(1, Math.round((img.width || maxDim) * scale));
      const targetH = Math.max(1, Math.round((img.height || maxDim) * scale));
      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(rawUrl);
        return;
      }
      ctx.fillStyle = '#111111';
      ctx.fillRect(0, 0, targetW, targetH);
      ctx.drawImage(img, 0, 0, targetW, targetH);
      resolve(canvas.toDataURL('image/jpeg', 0.82));
    };
    img.onerror = () => resolve(rawUrl);
    img.src = rawUrl;
  });
}

export const GalleryAdminTab: React.FC<GalleryAdminTabProps> = ({ gallery, onChange, onNotify }) => {
  // Draft model: edits here are NOT live on the site until Save Changes is pressed.
  const [draft, setDraft] = useState<GalleryConfig>(gallery);
  const [justSaved, setJustSaved] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [urlDraft, setUrlDraft] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const saveTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    setDraft(gallery);
  }, [gallery]);

  useEffect(() => () => window.clearTimeout(saveTimer.current), []);

  const isDirty = JSON.stringify(draft) !== JSON.stringify(gallery);
  const visibleCount = draft.images.filter((image) => image.enabled !== false).length;

  const handleSave = () => {
    if (!isDirty) return;
    onChange(draft);
    onNotify('Gallery saved. Photos are now live on the site.');
    setJustSaved(true);
    window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => setJustSaved(false), 2400);
  };

  const handleDiscard = () => {
    setDraft(gallery);
    setConfirmDeleteId(null);
    onNotify('Discarded unsaved Gallery changes.');
  };

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setIsUploading(true);
    try {
      const added: GalleryImage[] = [];
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        try {
          const src = await optimizePhotoFile(file);
          added.push({
            id: `gal-${Date.now()}-${i}`,
            src,
            caption: file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' '),
            enabled: true,
          });
        } catch {
          // Skip unreadable files; the rest still import.
        }
      }
      if (added.length > 0) {
        setDraft((prev) => ({ ...prev, images: [...prev.images, ...added] }));
        onNotify(
          `Added ${added.length} photo${added.length === 1 ? '' : 's'}. Press Save to publish.`
        );
      } else {
        onNotify('Could not read those image files.');
      }
    } finally {
      setIsUploading(false);
    }
  };

  const handleAddByUrl = () => {
    const url = urlDraft.trim();
    if (!url) return;
    setDraft((prev) => ({
      ...prev,
      images: [
        ...prev.images,
        { id: `gal-${Date.now()}`, src: url, caption: '', enabled: true },
      ],
    }));
    setUrlDraft('');
    onNotify('Photo added by URL. Press Save to publish.');
  };

  const updateImage = (id: string, patch: Partial<GalleryImage>) => {
    setDraft((prev) => ({
      ...prev,
      images: prev.images.map((image) => (image.id === id ? { ...image, ...patch } : image)),
    }));
  };

  const moveImage = (id: string, dir: 1 | -1) => {
    setDraft((prev) => {
      const idx = prev.images.findIndex((image) => image.id === id);
      const target = idx + dir;
      if (idx < 0 || target < 0 || target >= prev.images.length) return prev;
      const next = [...prev.images];
      const [item] = next.splice(idx, 1);
      next.splice(target, 0, item);
      return { ...prev, images: next };
    });
  };

  const deleteImage = (id: string) => {
    setDraft((prev) => ({ ...prev, images: prev.images.filter((image) => image.id !== id) }));
    setConfirmDeleteId(null);
    onNotify('Photo removed from draft. Press Save to apply.');
  };

  return (
    <div className="space-y-5">
      <div>
        <h3 className="font-display text-xl font-semibold text-[#E8DFC8]">
          Gallery — Journey Photographs
        </h3>
        <p className="text-xs text-[#9E9482] leading-relaxed max-w-2xl">
          Upload tons of journey photos here — they appear in the Gallery section after Dispatch.
          Uploaded photos are stored inside this browser&apos;s site configuration (same storage as
          the rest of Admin); use Export / Reset → Download to move them to another device.
          Press Save to publish any change.
        </p>
      </div>

      {/* Heading settings */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-lg border border-[#222732] bg-[#080808]">
        <div>
          <label className="block text-[11px] text-[#9E9482] mb-1">Gallery Kicker</label>
          <input
            type="text"
            value={draft.kicker}
            onChange={(e) => setDraft((prev) => ({ ...prev, kicker: e.target.value }))}
            className="w-full rounded border border-[#262B36] bg-[#0D1117] px-3 py-1.5 text-sm text-[#E8DFC8]"
          />
        </div>
        <div>
          <label className="block text-[11px] text-[#9E9482] mb-1">Gallery Heading</label>
          <input
            type="text"
            value={draft.heading}
            onChange={(e) => setDraft((prev) => ({ ...prev, heading: e.target.value }))}
            className="w-full rounded border border-[#262B36] bg-[#0D1117] px-3 py-1.5 text-sm text-[#E8DFC8]"
          />
        </div>
      </div>

      {/* Add photos */}
      <div className="p-4 rounded-lg border border-[#222732] bg-[#080808] space-y-3">
        <p className="text-xs font-medium text-[#E8DFC8]">Add photographs</p>
        <div className="flex flex-wrap items-center gap-2">
          <label
            className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md bg-[#C4A35A] text-[#080808] hover:bg-[#D2B36D] whitespace-nowrap ${
              isUploading ? 'opacity-60 pointer-events-none' : 'cursor-pointer'
            }`}
          >
            <ImagePlus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isUploading ? 'Processing…' : 'Upload photos from device'}</span>
            <input
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              disabled={isUploading}
              onChange={(e) => {
                void handleFiles(e.target.files);
                e.target.value = '';
              }}
            />
          </label>
          <span className="text-[11px] text-[#9E9482]">
            Select many at once — each is resized for the web automatically.
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 flex-1 min-w-[240px]">
            <Link2 className="w-3.5 h-3.5 text-[#9E9482] shrink-0" aria-hidden="true" />
            <input
              type="url"
              value={urlDraft}
              onChange={(e) => setUrlDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddByUrl();
                }
              }}
              placeholder="…or paste an image URL (https://…)"
              className="flex-1 rounded border border-[#262B36] bg-[#0D1117] px-3 py-1.5 text-xs text-[#E8DFC8]"
            />
          </div>
          <button
            type="button"
            onClick={handleAddByUrl}
            disabled={!urlDraft.trim()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md border border-[#C4A35A]/60 text-[#C4A35A] hover:bg-[#141820] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
          >
            <span>Add by URL</span>
          </button>
        </div>
        <p className="text-[11px] text-[#9E9482]">
          {draft.images.length} photo{draft.images.length === 1 ? '' : 's'} · {visibleCount} visible
          on site
        </p>
      </div>

      {/* Photo list */}
      {draft.images.length === 0 ? (
        <p className="text-xs text-[#9E9482] border border-dashed border-[#2D3340] rounded-lg px-4 py-8 text-center">
          No photographs yet. Upload your first journey photo above, add a caption, then press
          Save Changes.
        </p>
      ) : (
        <div className="space-y-3">
          {draft.images.map((image, idx) => (
            <div
              key={image.id}
              className={`p-3 rounded-lg border ${
                image.enabled === false ? 'border-[#5A1F1F] opacity-60' : 'border-[#222732]'
              } bg-[#080808] flex flex-col sm:flex-row gap-3 sm:items-center`}
            >
              <img
                src={image.src}
                alt={image.caption || 'Gallery photo'}
                referrerPolicy="no-referrer"
                className="w-full sm:w-28 h-20 object-cover rounded-md border border-[#2D3340] shrink-0 bg-[#0D1117]"
              />
              <div className="flex-1 min-w-0 space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-[#E8DFC8] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={image.enabled !== false}
                      onChange={(e) => updateImage(image.id, { enabled: e.target.checked })}
                      className="w-4 h-4 accent-[#C4A35A] cursor-pointer"
                      aria-label={`Show photo ${idx + 1} on site`}
                    />
                    <span>Show on site</span>
                  </label>
                  <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#9E9482]">
                    #{idx + 1}
                  </span>
                </div>
                <input
                  type="text"
                  value={image.caption}
                  onChange={(e) => updateImage(image.id, { caption: e.target.value })}
                  placeholder="Caption (optional) — where / when / what happened"
                  className="w-full rounded border border-[#262B36] bg-[#0D1117] px-3 py-1.5 text-xs text-[#E8DFC8]"
                  aria-label={`Caption for photo ${idx + 1}`}
                />
              </div>
              <div className="flex sm:flex-col items-center gap-1.5 shrink-0">
                <div className="flex sm:flex-col gap-1.5">
                  <button
                    type="button"
                    onClick={() => moveImage(image.id, -1)}
                    disabled={idx === 0}
                    className="p-1.5 rounded border border-[#2D3340] text-[#9E9482] hover:text-[#E8DFC8] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                    aria-label={`Move photo ${idx + 1} up`}
                    title="Move up"
                  >
                    <ChevronUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveImage(image.id, 1)}
                    disabled={idx === draft.images.length - 1}
                    className="p-1.5 rounded border border-[#2D3340] text-[#9E9482] hover:text-[#E8DFC8] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                    aria-label={`Move photo ${idx + 1} down`}
                    title="Move down"
                  >
                    <ChevronDown className="w-4 h-4" />
                  </button>
                </div>
                {confirmDeleteId === image.id ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => deleteImage(image.id)}
                      className="px-2 py-1.5 text-[11px] font-medium rounded bg-[#C41414] text-white hover:bg-[#A81111] cursor-pointer whitespace-nowrap"
                    >
                      Confirm delete
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="p-1.5 rounded border border-[#2D3340] text-[#9E9482] hover:text-[#E8DFC8] cursor-pointer"
                      aria-label="Cancel delete"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(image.id)}
                    className="p-1.5 rounded border border-[#2D3340] text-[#9E9482] hover:text-[#C41414] hover:border-[#C41414] cursor-pointer"
                    aria-label={`Delete photo ${idx + 1}`}
                    title="Delete photo"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Save bar — Gallery edits are drafts until saved (same pattern as Tech Stack) */}
      <div className="sticky bottom-0 z-10 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#2A3040] bg-[#0A0D12]/95 px-4 py-3 shadow-[0_-8px_24px_rgba(0,0,0,0.35)] backdrop-blur-xs">
        <p className="inline-flex items-center gap-2 text-xs">
          {isDirty ? (
            <>
              <span className="h-2 w-2 rounded-full bg-[#E60023]" aria-hidden="true" />
              <span className="font-medium text-[#E8DFC8]">Unsaved changes</span>
              <span className="text-[#9E9482]">— nothing on the site changes until you save.</span>
            </>
          ) : (
            <>
              <Check className="h-4 w-4 text-[#C4A35A]" aria-hidden="true" />
              <span className="text-[#9E9482]">All Gallery changes saved.</span>
            </>
          )}
        </p>

        <div className="flex items-center gap-2">
          {isDirty && (
            <button
              type="button"
              onClick={handleDiscard}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md border border-[#2D3340] text-[#B8AE99] hover:bg-[#161C26] cursor-pointer whitespace-nowrap"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Discard</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleSave}
            disabled={!isDirty || isUploading}
            className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md whitespace-nowrap transition-colors ${
              isDirty && !isUploading
                ? 'bg-[#C4A35A] text-[#080808] hover:bg-[#D2B36D] cursor-pointer'
                : 'border border-[#2D3340] text-[#6D6456] cursor-not-allowed'
            }`}
          >
            {justSaved ? (
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{justSaved ? 'Saved' : 'Save Changes'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
