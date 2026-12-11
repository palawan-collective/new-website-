import React, { useEffect, useRef, useState } from 'react';
import { Check, ImagePlus, Plus, RotateCcw, Save, Trash2, X } from 'lucide-react';
import { DEFAULT_SITE_CONFIG } from '../data/defaultSite';
import {
  AiPlatformEntry,
  AutomationAgentEntry,
  EcosystemLogoPreset,
  InfraSystemEntry,
  TechStackConfig,
} from '../types/site';
import { LOGO_PRESET_OPTIONS, renderEcosystemLogo } from './EcosystemLogos';

interface TechStackAdminTabProps {
  techStack: TechStackConfig;
  onChange: (next: TechStackConfig) => Promise<void>;
  onNotify: (msg: string) => void;
}

type StackSubTab = 'automations' | 'infrastructure' | 'aiPlatforms' | 'masthead';

async function optimizeImageFile(file: File): Promise<string> {
  // Keep SVGs as crisp vector data URLs
  if (file.type === 'image/svg+xml') {
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Failed to read SVG file'));
      reader.readAsDataURL(file);
    });
  }

  // Scale large raster logos cleanly while preserving alpha transparency
  const rawUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.readAsDataURL(file);
  });

  return await new Promise<string>((resolve) => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 280;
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
      // No background fill is ever painted: transparent pixels stay transparent.
      ctx.drawImage(img, 0, 0, targetW, targetH);

      // Trim fully-transparent margins so the artwork itself fills the logo
      // slot uniformly (logos often ship with large transparent padding).
      try {
        const pixels = ctx.getImageData(0, 0, targetW, targetH).data;
        let minX = targetW;
        let minY = targetH;
        let maxX = -1;
        let maxY = -1;
        for (let y = 0; y < targetH; y++) {
          for (let x = 0; x < targetW; x++) {
            if (pixels[(y * targetW + x) * 4 + 3] > 10) {
              if (x < minX) minX = x;
              if (x > maxX) maxX = x;
              if (y < minY) minY = y;
              if (y > maxY) maxY = y;
            }
          }
        }
        if (maxX >= 0 && (minX > 0 || minY > 0 || maxX < targetW - 1 || maxY < targetH - 1)) {
          const pad = 2;
          const cropX = Math.max(0, minX - pad);
          const cropY = Math.max(0, minY - pad);
          const cropW = Math.min(targetW - cropX, maxX - minX + 1 + pad * 2);
          const cropH = Math.min(targetH - cropY, maxY - minY + 1 + pad * 2);
          const cropped = document.createElement('canvas');
          cropped.width = cropW;
          cropped.height = cropH;
          const cropCtx = cropped.getContext('2d');
          if (cropCtx) {
            cropCtx.drawImage(canvas, cropX, cropY, cropW, cropH, 0, 0, cropW, cropH);
            resolve(cropped.toDataURL('image/png'));
            return;
          }
        }
      } catch {
        // Fall through to the untrimmed PNG below.
      }
      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = () => resolve(rawUrl);
    img.src = rawUrl;
  });
}

// Checkerboard shown behind uploaded logos in Admin so real transparency is
// visible (a solid preview box would make transparent art look opaque).
const TRANSPARENT_CHECKER_STYLE: React.CSSProperties = {
  backgroundImage:
    'conic-gradient(#434a59 25%, #22262f 0 50%, #434a59 0 75%, #22262f 0)',
  backgroundSize: '16px 16px',
};

export const TechStackAdminTab: React.FC<TechStackAdminTabProps> = ({
  techStack,
  onChange,
  onNotify,
}) => {
  const [subTab, setSubTab] = useState<StackSubTab>('automations');
  const [confirmRestore, setConfirmRestore] = useState(false);

  // Draft model: edits here are NOT live on the site until Save Changes is pressed.
  const [draft, setDraft] = useState<TechStackConfig>(techStack);
  const [justSaved, setJustSaved] = useState(false);
  const saveTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    setDraft(techStack);
  }, [techStack]);

  useEffect(() => () => window.clearTimeout(saveTimer.current), []);

  const isDirty = JSON.stringify(draft) !== JSON.stringify(techStack);
  const visibleAutomationCount = draft.automations.filter((a) => a.enabled !== false).length;
  const visibleInfraCount = draft.infrastructure.filter((i) => i.enabled !== false).length;
  const visiblePlatformCount = draft.aiPlatforms.filter((p) => p.enabled !== false).length;

  const [saving,setSaving]=useState(false);
  const handleSave = async () => {
    if (!isDirty || saving) return;
    setSaving(true);
    try { await onChange(draft); } catch { onNotify('Save failed. Use Save pending changes to retry.'); return; } finally { setSaving(false); }
    onNotify('Tech Stack saved to Neon for all devices.');
    setJustSaved(true);
    window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => setJustSaved(false), 2400);
  };

  const handleDiscard = () => {
    setDraft(techStack);
    onNotify('Discarded unsaved Tech Stack changes.');
  };

  const handleUpload = async (
    file: File | undefined,
    applyDataUrl: (url: string) => void
  ) => {
    if (!file) return;
    try {
      const dataUrl = await optimizeImageFile(file);
      applyDataUrl(dataUrl);
      onNotify(`Uploaded "${file.name}" from device. Press Save to apply.`);
    } catch {
      onNotify('Could not read that image file.');
    }
  };

  // Automation & ICM Agents CRUD (draft)
  const addAutomation = () => {
    const next: AutomationAgentEntry = {
      id: `auto-${Date.now()}`,
      name: 'New Agent / Automation',
      description: 'Describe what this workflow or service automates.',
      logoPreset: 'generic',
      enabled: true,
    };
    setDraft((prev) => ({ ...prev, automations: [...prev.automations, next] }));
    onNotify('Added new Automation / ICM (Interpretable Context Methodology) Agent. Press Save to apply.');
  };

  const updateAutomation = (id: string, patch: Partial<AutomationAgentEntry>) => {
    setDraft((prev) => ({
      ...prev,
      automations: prev.automations.map((a) => (a.id === id ? { ...a, ...patch } : a)),
    }));
  };

  const deleteAutomation = (id: string) => {
    setDraft((prev) => ({
      ...prev,
      automations: prev.automations.filter((a) => a.id !== id),
    }));
    onNotify('Removed Automation / ICM (Interpretable Context Methodology) Agent. Press Save to apply.');
  };

  // Infrastructure & Core Systems CRUD (draft)
  const addInfra = () => {
    const next: InfraSystemEntry = {
      id: `infra-${Date.now()}`,
      name: 'New System',
      role: 'INFRASTRUCTURE ROLE',
      logoPreset: 'generic',
      enabled: true,
    };
    setDraft((prev) => ({ ...prev, infrastructure: [...prev.infrastructure, next] }));
    onNotify('Added new Infrastructure System. Press Save to apply.');
  };

  const updateInfra = (id: string, patch: Partial<InfraSystemEntry>) => {
    setDraft((prev) => ({
      ...prev,
      infrastructure: prev.infrastructure.map((i) => (i.id === id ? { ...i, ...patch } : i)),
    }));
  };

  const deleteInfra = (id: string) => {
    setDraft((prev) => ({
      ...prev,
      infrastructure: prev.infrastructure.filter((i) => i.id !== id),
    }));
    onNotify('Removed Infrastructure System. Press Save to apply.');
  };

  // ICM Platforms CRUD (draft)
  const addAiPlatform = () => {
    const next: AiPlatformEntry = {
      id: `ai-${Date.now()}`,
      name: 'New Model',
      subtitle: 'WORKFLOW · TASKS',
      description: 'Role and tasks handled by this model.',
      logoPreset: 'generic',
      enabled: true,
    };
    setDraft((prev) => ({ ...prev, aiPlatforms: [...prev.aiPlatforms, next] }));
    onNotify('Added new ICM (Interpretable Context Methodology) Platform. Press Save to apply.');
  };

  const updateAiPlatform = (id: string, patch: Partial<AiPlatformEntry>) => {
    setDraft((prev) => ({
      ...prev,
      aiPlatforms: prev.aiPlatforms.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    }));
  };

  const deleteAiPlatform = (id: string) => {
    setDraft((prev) => ({
      ...prev,
      aiPlatforms: prev.aiPlatforms.filter((p) => p.id !== id),
    }));
    onNotify('Removed ICM (Interpretable Context Methodology) Platform. Press Save to apply.');
  };

  return (
    <div className="space-y-6">
      {/* Section Visibility & Sub-navigation */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-lg border border-[#222732] bg-[#080808]">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              {
                id: 'automations',
                label: `Automation & ICM Agents (${visibleAutomationCount}/${draft.automations.length})`,
              },
              {
                id: 'infrastructure',
                label: `Infrastructure & Core Systems (${visibleInfraCount}/${draft.infrastructure.length})`,
              },
              {
                id: 'aiPlatforms',
                label: `ICM Platforms (${visiblePlatformCount}/${draft.aiPlatforms.length})`,
              },
              { id: 'masthead', label: 'Masthead & Banner' },
            ] as { id: StackSubTab; label: string }[]
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                subTab === t.id
                  ? 'bg-[#C4A35A] text-[#080808]'
                  : 'border border-[#262B36] text-[#B8AE99] hover:text-[#E8DFC8]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-4">
          <label className="inline-flex items-center gap-2 text-xs text-[#E8DFC8] cursor-pointer">
            <input
              type="checkbox"
              checked={draft.enabled}
              onChange={(e) => setDraft((prev) => ({ ...prev, enabled: e.target.checked }))}
              className="accent-[#C4A35A]"
            />
            <span>Show Section</span>
          </label>

          {confirmRestore ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setDraft(
                    JSON.parse(JSON.stringify(DEFAULT_SITE_CONFIG.techStack)) as TechStackConfig
                  );
                  setConfirmRestore(false);
                  onNotify('Default Tech Stack loaded. Press Save to apply.');
                }}
                className="px-2.5 py-1 text-xs font-medium rounded bg-[#D6001C] text-white cursor-pointer"
              >
                Confirm Restore
              </button>
              <button
                type="button"
                onClick={() => setConfirmRestore(false)}
                className="px-2 py-1 text-xs rounded border border-[#2D3340] cursor-pointer"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmRestore(true)}
              className="inline-flex items-center gap-1 text-xs text-[#9E9482] hover:text-[#E8DFC8] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Restore Defaults</span>
            </button>
          )}
        </div>
      </div>

      {/* SUBTAB 1: AUTOMATION & ICM AGENTS */}
      {subTab === 'automations' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-xl font-semibold text-[#E8DFC8]">
                Automation &amp; ICM (Interpretable Context Methodology) Agents
              </h3>
              <p className="text-xs text-[#9E9482]">
                Upload exact PNG, SVG, JPG, or WebP logo images directly from your device, or edit text and delete items.
              </p>
            </div>
            <button
              type="button"
              onClick={addAutomation}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md bg-[#C4A35A] text-[#080808] hover:bg-[#D2B36D] cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Agent</span>
            </button>
          </div>

          <div className="space-y-3">
            {draft.automations.map((item) => (
              <div
                key={item.id}
                className={`p-4 rounded-lg border ${item.enabled === false ? 'border-[#5A1F1F] opacity-55' : 'border-[#222732]'} bg-[#080808] grid grid-cols-1 md:grid-cols-12 gap-4 items-center`}
              >
                {/* Per-product visibility */}
                <div className="md:col-span-12 flex items-center justify-between gap-3">
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-[#E8DFC8] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={item.enabled !== false}
                      onChange={(e) => updateAutomation(item.id, { enabled: e.target.checked })}
                      className="w-4 h-4 accent-[#C4A35A] cursor-pointer"
                      aria-label={`Show ${item.name} on site`}
                    />
                    <span>Show on site</span>
                  </label>
                  <span
                    className={`text-[10px] font-mono uppercase tracking-[0.14em] ${item.enabled === false ? 'text-[#E60023]' : 'text-[#9E9482]'}`}
                  >
                    {item.enabled === false ? 'Hidden' : 'Visible'}
                  </span>
                </div>

                {/* Logo Preview + Upload From Device */}
                <div className="md:col-span-3 flex flex-col items-center gap-2">
                  <div
                    style={item.customImage ? TRANSPARENT_CHECKER_STYLE : undefined}
                    className={`w-full h-20 rounded-md border ${item.customImage ? 'border-[#2D3340]' : 'border-[#C9BEA8] bg-[#F8F3E8]'} flex items-center justify-center p-2`}
                  >
                    {item.customImage ? (
                      <img
                        src={item.customImage}
                        alt={item.name}
                        className="max-h-14 max-w-full object-contain"
                      />
                    ) : (
                      <div className="text-[#141414]">
                        {renderEcosystemLogo(item.logoPreset, 'h-12 w-auto')}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 w-full">
                    <label className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium rounded border border-[#C4A35A]/60 text-[#C4A35A] hover:bg-[#141820] cursor-pointer whitespace-nowrap">
                      <ImagePlus className="w-3.5 h-3.5" />
                      <span>Upload Logo</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) =>
                          handleUpload(e.target.files?.[0], (url) =>
                            updateAutomation(item.id, { customImage: url })
                          )
                        }
                      />
                    </label>
                    {item.customImage && (
                      <button
                        type="button"
                        onClick={() => updateAutomation(item.id, { customImage: undefined })}
                        className="p-1.5 rounded border border-[#2D3340] text-[#9E9482] hover:text-[#D6001C] cursor-pointer"
                        title="Remove uploaded image"
                        aria-label="Remove uploaded image"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <p className="text-[10px] leading-snug text-[#9E9482] text-center">
                    Transparent PNG/SVG recommended — transparency is preserved.
                  </p>
                </div>

                {/* Fields */}
                <div className="md:col-span-8 space-y-2.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] text-[#9E9482] mb-1">Name</label>
                      <input
                        type="text"
                        value={item.name}
                        onChange={(e) => updateAutomation(item.id, { name: e.target.value })}
                        className="w-full rounded border border-[#262B36] bg-[#0D1117] px-3 py-1.5 text-sm text-[#E8DFC8]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-[#9E9482] mb-1">Fallback Preset Icon</label>
                      <select
                        value={item.logoPreset}
                        onChange={(e) =>
                          updateAutomation(item.id, {
                            logoPreset: e.target.value as EcosystemLogoPreset,
                          })
                        }
                        className="w-full rounded border border-[#262B36] bg-[#0D1117] px-3 py-1.5 text-xs text-[#E8DFC8]"
                      >
                        {LOGO_PRESET_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] text-[#9E9482] mb-1">Description</label>
                    <input
                      type="text"
                      value={item.description}
                      onChange={(e) => updateAutomation(item.id, { description: e.target.value })}
                      className="w-full rounded border border-[#262B36] bg-[#0D1117] px-3 py-1.5 text-xs text-[#E8DFC8]"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] text-[#9E9482] mb-1">
                      Website URL (logo links here — blank = no link)
                    </label>
                    <input
                      type="url"
                      inputMode="url"
                      placeholder="https://…"
                      value={item.url ?? ''}
                      onChange={(e) =>
                        updateAutomation(item.id, { url: e.target.value.trim() || undefined })
                      }
                      className="w-full rounded border border-[#262B36] bg-[#0D1117] px-3 py-1.5 text-xs text-[#E8DFC8]"
                    />
                  </div>
                </div>

                {/* Delete */}
                <div className="md:col-span-1 flex justify-end">
                  <button
                    type="button"
                    onClick={() => deleteAutomation(item.id)}
                    className="p-2 rounded-md border border-[#2D3340] text-[#9E9482] hover:text-[#D6001C] hover:border-[#D6001C] cursor-pointer"
                    aria-label={`Delete ${item.name}`}
                    title={`Delete ${item.name}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SUBTAB 2: INFRASTRUCTURE & CORE SYSTEMS */}
      {subTab === 'infrastructure' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-xl font-semibold text-[#E8DFC8]">
                Infrastructure &amp; Core Systems
              </h3>
              <p className="text-xs text-[#9E9482]">
                Upload exact brand logos from your device, edit system roles, add new tools, or delete cards.
              </p>
            </div>
            <button
              type="button"
              onClick={addInfra}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md bg-[#C4A35A] text-[#080808] hover:bg-[#D2B36D] cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add System</span>
            </button>
          </div>

          <div className="space-y-3">
            {draft.infrastructure.map((item) => (
              <div
                key={item.id}
                className={`p-4 rounded-lg border ${item.enabled === false ? 'border-[#5A1F1F] opacity-55' : 'border-[#222732]'} bg-[#080808] grid grid-cols-1 md:grid-cols-12 gap-4 items-center`}
              >
                {/* Per-product visibility */}
                <div className="md:col-span-12 flex items-center justify-between gap-3">
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-[#E8DFC8] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={item.enabled !== false}
                      onChange={(e) => updateInfra(item.id, { enabled: e.target.checked })}
                      className="w-4 h-4 accent-[#C4A35A] cursor-pointer"
                      aria-label={`Show ${item.name} on site`}
                    />
                    <span>Show on site</span>
                  </label>
                  <span
                    className={`text-[10px] font-mono uppercase tracking-[0.14em] ${item.enabled === false ? 'text-[#E60023]' : 'text-[#9E9482]'}`}
                  >
                    {item.enabled === false ? 'Hidden' : 'Visible'}
                  </span>
                </div>

                {/* Logo Preview + Upload */}
                <div className="md:col-span-3 flex flex-col items-center gap-2">
                  <div
                    style={item.customImage ? TRANSPARENT_CHECKER_STYLE : undefined}
                    className={`w-full h-20 rounded-md border ${item.customImage ? 'border-[#2D3340]' : 'border-[#C9BEA8] bg-[#F8F3E8]'} flex items-center justify-center p-2`}
                  >
                    {item.customImage ? (
                      <img
                        src={item.customImage}
                        alt={item.name}
                        className="max-h-12 max-w-full object-contain"
                      />
                    ) : (
                      <div className="text-[#141414]">
                        {renderEcosystemLogo(item.logoPreset, 'w-8 h-8')}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 w-full">
                    <label className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium rounded border border-[#C4A35A]/60 text-[#C4A35A] hover:bg-[#141820] cursor-pointer whitespace-nowrap">
                      <ImagePlus className="w-3.5 h-3.5" />
                      <span>Upload Logo</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) =>
                          handleUpload(e.target.files?.[0], (url) =>
                            updateInfra(item.id, { customImage: url })
                          )
                        }
                      />
                    </label>
                    {item.customImage && (
                      <button
                        type="button"
                        onClick={() => updateInfra(item.id, { customImage: undefined })}
                        className="p-1.5 rounded border border-[#2D3340] text-[#9E9482] hover:text-[#D6001C] cursor-pointer"
                        title="Remove uploaded image"
                        aria-label="Remove uploaded image"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <p className="text-[10px] leading-snug text-[#9E9482] text-center">
                    Transparent PNG/SVG recommended — transparency is preserved.
                  </p>
                </div>

                {/* Fields */}
                <div className="md:col-span-8 grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] text-[#9E9482] mb-1">System Name</label>
                    <input
                      type="text"
                      value={item.name}
                      onChange={(e) => updateInfra(item.id, { name: e.target.value })}
                      className="w-full rounded border border-[#262B36] bg-[#0D1117] px-3 py-1.5 text-sm text-[#E8DFC8]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#9E9482] mb-1">Role Label</label>
                    <input
                      type="text"
                      value={item.role}
                      onChange={(e) => updateInfra(item.id, { role: e.target.value })}
                      className="w-full rounded border border-[#262B36] bg-[#0D1117] px-3 py-1.5 text-xs text-[#E8DFC8]"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="block text-[11px] text-[#9E9482] mb-1">
                      Website URL (logo links here — blank = no link)
                    </label>
                    <input
                      type="url"
                      inputMode="url"
                      placeholder="https://…"
                      value={item.url ?? ''}
                      onChange={(e) =>
                        updateInfra(item.id, { url: e.target.value.trim() || undefined })
                      }
                      className="w-full rounded border border-[#262B36] bg-[#0D1117] px-3 py-1.5 text-xs text-[#E8DFC8]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#9E9482] mb-1">Fallback Preset Icon</label>
                    <select
                      value={item.logoPreset}
                      onChange={(e) =>
                        updateInfra(item.id, {
                          logoPreset: e.target.value as EcosystemLogoPreset,
                        })
                      }
                      className="w-full rounded border border-[#262B36] bg-[#0D1117] px-3 py-1.5 text-xs text-[#E8DFC8]"
                    >
                      {LOGO_PRESET_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Delete */}
                <div className="md:col-span-1 flex justify-end">
                  <button
                    type="button"
                    onClick={() => deleteInfra(item.id)}
                    className="p-2 rounded-md border border-[#2D3340] text-[#9E9482] hover:text-[#D6001C] hover:border-[#D6001C] cursor-pointer"
                    aria-label={`Delete ${item.name}`}
                    title={`Delete ${item.name}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SUBTAB 3: ICM PLATFORMS & DEVELOPMENT */}
      {subTab === 'aiPlatforms' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-xl font-semibold text-[#E8DFC8]">
                ICM (Interpretable Context Methodology) Platforms &amp; Development
              </h3>
              <p className="text-xs text-[#9E9482]">
                Upload custom logo images from your device, update crimson tag bars, or add/remove cards.
              </p>
            </div>
            <button
              type="button"
              onClick={addAiPlatform}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md bg-[#C4A35A] text-[#080808] hover:bg-[#D2B36D] cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Platform</span>
            </button>
          </div>

          <div className="space-y-3">
            {draft.aiPlatforms.map((item) => (
              <div
                key={item.id}
                className={`p-4 rounded-lg border ${item.enabled === false ? 'border-[#5A1F1F] opacity-55' : 'border-[#222732]'} bg-[#080808] grid grid-cols-1 md:grid-cols-12 gap-4 items-center`}
              >
                {/* Per-product visibility */}
                <div className="md:col-span-12 flex items-center justify-between gap-3">
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-[#E8DFC8] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={item.enabled !== false}
                      onChange={(e) => updateAiPlatform(item.id, { enabled: e.target.checked })}
                      className="w-4 h-4 accent-[#C4A35A] cursor-pointer"
                      aria-label={`Show ${item.name} on site`}
                    />
                    <span>Show on site</span>
                  </label>
                  <span
                    className={`text-[10px] font-mono uppercase tracking-[0.14em] ${item.enabled === false ? 'text-[#E60023]' : 'text-[#9E9482]'}`}
                  >
                    {item.enabled === false ? 'Hidden' : 'Visible'}
                  </span>
                </div>

                {/* Logo Preview + Upload */}
                <div className="md:col-span-3 flex flex-col items-center gap-2">
                  <div
                    style={item.customImage ? TRANSPARENT_CHECKER_STYLE : undefined}
                    className={`w-full h-20 rounded-md border ${item.customImage ? 'border-[#2D3340]' : 'border-[#C9BEA8] bg-[#F8F3E8]'} flex items-center justify-center p-2`}
                  >
                    {item.customImage ? (
                      <img
                        src={item.customImage}
                        alt={item.name}
                        className="max-h-12 max-w-full object-contain"
                      />
                    ) : (
                      <div className="text-[#141414]">
                        {renderEcosystemLogo(item.logoPreset, 'w-7 h-7')}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 w-full">
                    <label className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium rounded border border-[#C4A35A]/60 text-[#C4A35A] hover:bg-[#141820] cursor-pointer whitespace-nowrap">
                      <ImagePlus className="w-3.5 h-3.5" />
                      <span>Upload Logo</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) =>
                          handleUpload(e.target.files?.[0], (url) =>
                            updateAiPlatform(item.id, { customImage: url })
                          )
                        }
                      />
                    </label>
                    {item.customImage && (
                      <button
                        type="button"
                        onClick={() => updateAiPlatform(item.id, { customImage: undefined })}
                        className="p-1.5 rounded border border-[#2D3340] text-[#9E9482] hover:text-[#D6001C] cursor-pointer"
                        title="Remove uploaded image"
                        aria-label="Remove uploaded image"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <p className="text-[10px] leading-snug text-[#9E9482] text-center">
                    Transparent PNG/SVG recommended — transparency is preserved.
                  </p>
                </div>

                {/* Fields */}
                <div className="md:col-span-8 space-y-2.5">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] text-[#9E9482] mb-1">Name</label>
                      <input
                        type="text"
                        value={item.name}
                        onChange={(e) => updateAiPlatform(item.id, { name: e.target.value })}
                        className="w-full rounded border border-[#262B36] bg-[#0D1117] px-3 py-1.5 text-sm text-[#E8DFC8]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-[#9E9482] mb-1">Crimson Banner Bar</label>
                      <input
                        type="text"
                        value={item.subtitle}
                        onChange={(e) => updateAiPlatform(item.id, { subtitle: e.target.value })}
                        className="w-full rounded border border-[#262B36] bg-[#0D1117] px-3 py-1.5 text-xs text-[#E8DFC8]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-[#9E9482] mb-1">Fallback Preset</label>
                      <select
                        value={item.logoPreset}
                        onChange={(e) =>
                          updateAiPlatform(item.id, {
                            logoPreset: e.target.value as EcosystemLogoPreset,
                          })
                        }
                        className="w-full rounded border border-[#262B36] bg-[#0D1117] px-3 py-1.5 text-xs text-[#E8DFC8]"
                      >
                        {LOGO_PRESET_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] text-[#9E9482] mb-1">Description</label>
                    <input
                      type="text"
                      value={item.description}
                      onChange={(e) => updateAiPlatform(item.id, { description: e.target.value })}
                      className="w-full rounded border border-[#262B36] bg-[#0D1117] px-3 py-1.5 text-xs text-[#E8DFC8]"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] text-[#9E9482] mb-1">
                      Website URL (logo links here — blank = no link)
                    </label>
                    <input
                      type="url"
                      inputMode="url"
                      placeholder="https://…"
                      value={item.url ?? ''}
                      onChange={(e) =>
                        updateAiPlatform(item.id, { url: e.target.value.trim() || undefined })
                      }
                      className="w-full rounded border border-[#262B36] bg-[#0D1117] px-3 py-1.5 text-xs text-[#E8DFC8]"
                    />
                  </div>
                </div>

                {/* Delete */}
                <div className="md:col-span-1 flex justify-end">
                  <button
                    type="button"
                    onClick={() => deleteAiPlatform(item.id)}
                    className="p-2 rounded-md border border-[#2D3340] text-[#9E9482] hover:text-[#D6001C] hover:border-[#D6001C] cursor-pointer"
                    aria-label={`Delete ${item.name}`}
                    title={`Delete ${item.name}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SUBTAB 4: MASTHEAD & BANNER TEXT */}
      {subTab === 'masthead' && (
        <div className="p-5 rounded-lg border border-[#222732] bg-[#080808] space-y-4">
          <h3 className="font-display text-xl font-semibold text-[#E8DFC8]">
            Masthead &amp; Crimson Banner Copy
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs text-[#9E9482] mb-1">Brand Sub-strip</label>
              <input
                type="text"
                value={draft.mastheadSubtitle}
                onChange={(e) => setDraft((prev) => ({ ...prev, mastheadSubtitle: e.target.value }))}
                className="w-full rounded-md border border-[#262B36] bg-[#0D1117] px-3 py-2 text-xs text-[#E8DFC8]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#9E9482] mb-1">Section Title</label>
              <input
                type="text"
                value={draft.sectionTitle}
                onChange={(e) => setDraft((prev) => ({ ...prev, sectionTitle: e.target.value }))}
                className="w-full rounded-md border border-[#262B36] bg-[#0D1117] px-3 py-2 text-xs text-[#E8DFC8]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#9E9482] mb-1">Crimson Banner Text</label>
              <input
                type="text"
                value={draft.bannerText}
                onChange={(e) => setDraft((prev) => ({ ...prev, bannerText: e.target.value }))}
                className="w-full rounded-md border border-[#262B36] bg-[#0D1117] px-3 py-2 text-xs text-[#E8DFC8]"
              />
            </div>
          </div>
        </div>
      )}

      {/* Save bar — Tech Stack edits are drafts until saved */}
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
              <span className="text-[#9E9482]">All Tech Stack changes saved.</span>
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
            disabled={!isDirty || saving}
            className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md whitespace-nowrap transition-colors ${
              isDirty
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
