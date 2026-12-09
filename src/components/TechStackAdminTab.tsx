import React, { useState } from 'react';
import { ImagePlus, Plus, RotateCcw, Trash2, X } from 'lucide-react';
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
  onChange: (next: TechStackConfig) => void;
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
      ctx.drawImage(img, 0, 0, targetW, targetH);
      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = () => resolve(rawUrl);
    img.src = rawUrl;
  });
}

export const TechStackAdminTab: React.FC<TechStackAdminTabProps> = ({
  techStack,
  onChange,
  onNotify,
}) => {
  const [subTab, setSubTab] = useState<StackSubTab>('automations');
  const [confirmRestore, setConfirmRestore] = useState(false);

  const handleUpload = async (
    file: File | undefined,
    applyDataUrl: (url: string) => void
  ) => {
    if (!file) return;
    try {
      const dataUrl = await optimizeImageFile(file);
      applyDataUrl(dataUrl);
      onNotify(`Uploaded "${file.name}" from device.`);
    } catch {
      onNotify('Could not read that image file.');
    }
  };

  // Automation & ICM Agents CRUD
  const addAutomation = () => {
    const next: AutomationAgentEntry = {
      id: `auto-${Date.now()}`,
      name: 'New Agent / Automation',
      description: 'Describe what this workflow or service automates.',
      logoPreset: 'generic',
    };
    onChange({ ...techStack, automations: [...techStack.automations, next] });
    onNotify('Added new Automation / ICM (Interpretable Context Methodology) Agent.');
  };

  const updateAutomation = (id: string, patch: Partial<AutomationAgentEntry>) => {
    onChange({
      ...techStack,
      automations: techStack.automations.map((a) => (a.id === id ? { ...a, ...patch } : a)),
    });
  };

  const deleteAutomation = (id: string) => {
    onChange({
      ...techStack,
      automations: techStack.automations.filter((a) => a.id !== id),
    });
    onNotify('Removed Automation / ICM (Interpretable Context Methodology) Agent.');
  };

  // Infrastructure & Core Systems CRUD
  const addInfra = () => {
    const next: InfraSystemEntry = {
      id: `infra-${Date.now()}`,
      name: 'New System',
      role: 'INFRASTRUCTURE ROLE',
      logoPreset: 'generic',
    };
    onChange({ ...techStack, infrastructure: [...techStack.infrastructure, next] });
    onNotify('Added new Infrastructure System.');
  };

  const updateInfra = (id: string, patch: Partial<InfraSystemEntry>) => {
    onChange({
      ...techStack,
      infrastructure: techStack.infrastructure.map((i) => (i.id === id ? { ...i, ...patch } : i)),
    });
  };

  const deleteInfra = (id: string) => {
    onChange({
      ...techStack,
      infrastructure: techStack.infrastructure.filter((i) => i.id !== id),
    });
    onNotify('Removed Infrastructure System.');
  };

  // ICM Platforms CRUD
  const addAiPlatform = () => {
    const next: AiPlatformEntry = {
      id: `ai-${Date.now()}`,
      name: 'New Model',
      subtitle: 'WORKFLOW · TASKS',
      description: 'Role and tasks handled by this model.',
      logoPreset: 'generic',
    };
    onChange({ ...techStack, aiPlatforms: [...techStack.aiPlatforms, next] });
    onNotify('Added new ICM (Interpretable Context Methodology) Platform.');
  };

  const updateAiPlatform = (id: string, patch: Partial<AiPlatformEntry>) => {
    onChange({
      ...techStack,
      aiPlatforms: techStack.aiPlatforms.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    });
  };

  const deleteAiPlatform = (id: string) => {
    onChange({
      ...techStack,
      aiPlatforms: techStack.aiPlatforms.filter((p) => p.id !== id),
    });
    onNotify('Removed ICM (Interpretable Context Methodology) Platform.');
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
                label: `Automation & ICM Agents (${techStack.automations.length})`,
              },
              {
                id: 'infrastructure',
                label: `Infrastructure & Core Systems (${techStack.infrastructure.length})`,
              },
              {
                id: 'aiPlatforms',
                label: `ICM Platforms (${techStack.aiPlatforms.length})`,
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
              checked={techStack.enabled}
              onChange={(e) => onChange({ ...techStack, enabled: e.target.checked })}
              className="accent-[#C4A35A]"
            />
            <span>Show Section</span>
          </label>

          {confirmRestore ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  onChange(DEFAULT_SITE_CONFIG.techStack);
                  setConfirmRestore(false);
                  onNotify('Restored default Tech Stack.');
                }}
                className="px-2.5 py-1 text-xs font-medium rounded bg-[#C41414] text-white cursor-pointer"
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
            {techStack.automations.map((item) => (
              <div
                key={item.id}
                className="p-4 rounded-lg border border-[#222732] bg-[#080808] grid grid-cols-1 md:grid-cols-12 gap-4 items-center"
              >
                {/* Logo Preview + Upload From Device */}
                <div className="md:col-span-3 flex flex-col items-center gap-2">
                  <div className="w-full h-20 rounded-md border border-[#C9BEA8] bg-[#F8F3E8] flex items-center justify-center p-2">
                    {item.customImage ? (
                      <img
                        src={item.customImage}
                        alt={item.name}
                        className="max-h-14 max-w-full object-contain"
                      />
                    ) : (
                      <div className="text-[#141414]">
                        {renderEcosystemLogo(item.logoPreset, 'h-12 w-auto text-[#141414]')}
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
                        className="p-1.5 rounded border border-[#2D3340] text-[#9E9482] hover:text-[#C41414] cursor-pointer"
                        title="Remove uploaded image"
                        aria-label="Remove uploaded image"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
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
                </div>

                {/* Delete */}
                <div className="md:col-span-1 flex justify-end">
                  <button
                    type="button"
                    onClick={() => deleteAutomation(item.id)}
                    className="p-2 rounded-md border border-[#2D3340] text-[#9E9482] hover:text-[#C41414] hover:border-[#C41414] cursor-pointer"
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
            {techStack.infrastructure.map((item) => (
              <div
                key={item.id}
                className="p-4 rounded-lg border border-[#222732] bg-[#080808] grid grid-cols-1 md:grid-cols-12 gap-4 items-center"
              >
                {/* Logo Preview + Upload */}
                <div className="md:col-span-3 flex flex-col items-center gap-2">
                  <div className="w-full h-20 rounded-md border border-[#C9BEA8] bg-[#F8F3E8] flex items-center justify-center p-2">
                    {item.customImage ? (
                      <img
                        src={item.customImage}
                        alt={item.name}
                        className="max-h-12 max-w-full object-contain"
                      />
                    ) : (
                      <div className="text-[#141414]">
                        {renderEcosystemLogo(item.logoPreset, 'w-8 h-8 text-[#141414]')}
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
                        className="p-1.5 rounded border border-[#2D3340] text-[#9E9482] hover:text-[#C41414] cursor-pointer"
                        title="Remove uploaded image"
                        aria-label="Remove uploaded image"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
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
                    className="p-2 rounded-md border border-[#2D3340] text-[#9E9482] hover:text-[#C41414] hover:border-[#C41414] cursor-pointer"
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
            {techStack.aiPlatforms.map((item) => (
              <div
                key={item.id}
                className="p-4 rounded-lg border border-[#222732] bg-[#080808] grid grid-cols-1 md:grid-cols-12 gap-4 items-center"
              >
                {/* Logo Preview + Upload */}
                <div className="md:col-span-3 flex flex-col items-center gap-2">
                  <div className="w-full h-20 rounded-md border border-[#C9BEA8] bg-[#F8F3E8] flex items-center justify-center p-2">
                    {item.customImage ? (
                      <img
                        src={item.customImage}
                        alt={item.name}
                        className="max-h-12 max-w-full object-contain"
                      />
                    ) : (
                      <div className="text-[#141414]">
                        {renderEcosystemLogo(item.logoPreset, 'w-7 h-7 text-[#141414]')}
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
                        className="p-1.5 rounded border border-[#2D3340] text-[#9E9482] hover:text-[#C41414] cursor-pointer"
                        title="Remove uploaded image"
                        aria-label="Remove uploaded image"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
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
                </div>

                {/* Delete */}
                <div className="md:col-span-1 flex justify-end">
                  <button
                    type="button"
                    onClick={() => deleteAiPlatform(item.id)}
                    className="p-2 rounded-md border border-[#2D3340] text-[#9E9482] hover:text-[#C41414] hover:border-[#C41414] cursor-pointer"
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
                value={techStack.mastheadSubtitle}
                onChange={(e) => onChange({ ...techStack, mastheadSubtitle: e.target.value })}
                className="w-full rounded-md border border-[#262B36] bg-[#0D1117] px-3 py-2 text-xs text-[#E8DFC8]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#9E9482] mb-1">Section Title</label>
              <input
                type="text"
                value={techStack.sectionTitle}
                onChange={(e) => onChange({ ...techStack, sectionTitle: e.target.value })}
                className="w-full rounded-md border border-[#262B36] bg-[#0D1117] px-3 py-2 text-xs text-[#E8DFC8]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#9E9482] mb-1">Crimson Banner Text</label>
              <input
                type="text"
                value={techStack.bannerText}
                onChange={(e) => onChange({ ...techStack, bannerText: e.target.value })}
                className="w-full rounded-md border border-[#262B36] bg-[#0D1117] px-3 py-2 text-xs text-[#E8DFC8]"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
