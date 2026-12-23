import React, { useEffect, useState } from 'react';
import {
  Archive,
  ArrowDown,
  ArrowUp,
  Copy,
  Eye,
  Link2,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import {
  CURRENCIES,
  KIND_LABELS,
  PRICE_PERIODS,
  SETUP_TYPES,
  STATUS_LABELS,
  TOOL_ACCESS,
  TOOL_AVAILABILITY,
  availabilityLabel,
  normalizeTool,
  publishProblems,
  type AdminToolRow,
  type CurrencyCode,
  type PricePeriod,
  type SetupType,
  type ToolAccess,
  type ToolAvailability,
  type ToolChangeEntry,
  type ToolKind,
  type ToolRecord,
} from '../data/tools';

interface ToolsAdminTabProps {
  adminKey: string;
  onNotify: (message: string) => void;
}

interface ListText {
  chips: string;
  inputs: string;
  outputs: string;
}

const EMPTY_TEXT: ListText = { chips: '', inputs: '', outputs: '' };

const inputCls =
  'w-full rounded-md border border-[#262B36] bg-[#080808] px-3 py-2 text-sm text-[#E8DFC8] placeholder:text-[#6E7681] focus:outline-none focus:border-[#C4A35A]';
const labelCls = 'block text-xs text-[#9E9482] mb-1';
const smallBtn =
  'inline-flex items-center gap-1.5 rounded-md border border-[#2D3340] px-2.5 py-1.5 text-xs font-medium text-[#E8DFC8] hover:border-[#C4A35A] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer';
const primaryBtn =
  'inline-flex items-center gap-1.5 rounded-md bg-[#C4A35A] px-3 py-1.5 text-xs font-semibold text-[#080808] hover:bg-[#D2B36D] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer';
const dangerBtn =
  'inline-flex items-center gap-1.5 rounded-md border border-[#5A2020] px-2.5 py-1.5 text-xs font-medium text-[#FF8A8A] hover:border-[#D6001C] hover:bg-[#2A0F10] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer';
const sectionTitle = 'font-mono text-[10px] uppercase tracking-[0.16em] text-[#C4A35A] mb-2';
const checkCls = 'h-4 w-4 accent-[#C4A35A] cursor-pointer';

function cloneTool(tool: ToolRecord): ToolRecord {
  return JSON.parse(JSON.stringify(tool)) as ToolRecord;
}

function toListText(tool: ToolRecord): ListText {
  return {
    chips: tool.chips.join(', '),
    inputs: tool.inputs.join('\n'),
    outputs: tool.outputs.join('\n'),
  };
}

function statusBadgeClass(status: AdminToolRow['status']): string {
  if (status === 'live') return 'border-[#2E5A3C] bg-[#122016] text-[#B7E4C4]';
  if (status === 'archived') return 'border-[#3A3320] bg-[#1A1710] text-[#B8AE99]';
  return 'border-[#4A3F20] bg-[#1C1810] text-[#E3C072]';
}

export function ToolsAdminTab({ adminKey, onNotify }: ToolsAdminTabProps) {
  const [rows, setRows] = useState<AdminToolRow[]>([]);
  const [log, setLog] = useState<ToolChangeEntry[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draft, setDraft] = useState<ToolRecord | null>(null);
  const [text, setText] = useState<ListText>(EMPTY_TEXT);
  const [initializing, setInitializing] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [urlInput, setUrlInput] = useState('');
  const [inspectKind, setInspectKind] = useState<ToolKind>('free-tool');
  const [urlNotes, setUrlNotes] = useState<string[]>([]);
  const [confirm, setConfirm] = useState<{ action: 'unpublish' | 'archive' | 'delete'; id: string } | null>(null);

  async function api(body?: Record<string, unknown>): Promise<any> {
    const response = await fetch('/api/admin/tools', {
      method: body ? 'POST' : 'GET',
      headers: {
        Authorization: `Bearer ${adminKey}`,
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const message = typeof data.error === 'string' ? data.error : `Request failed (${response.status}).`;
      throw new Error(message);
    }
    return data;
  }

  const selectedRow = rows.find((row) => row.id === selectedId) ?? null;
  const dirty = !!draft && !!selectedRow && JSON.stringify(draft) !== JSON.stringify(selectedRow.draft);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const data = await api();
        if (cancelled) return;
        setRows(Array.isArray(data.tools) ? data.tools : []);
        setLog(Array.isArray(data.log) ? data.log : []);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Could not load the tool registry.');
      } finally {
        if (!cancelled) setInitializing(false);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adminKey]);

  function selectRow(row: AdminToolRow, override?: ToolRecord) {
    const next = cloneTool(override ?? row.draft);
    setSelectedId(row.id);
    setDraft(next);
    setText(toListText(next));
    setConfirm(null);
  }

  function clearSelection() {
    setSelectedId(null);
    setDraft(null);
    setText(EMPTY_TEXT);
    setConfirm(null);
    setUrlNotes([]);
  }

  async function reloadList(): Promise<AdminToolRow[]> {
    const data = await api();
    const nextRows: AdminToolRow[] = Array.isArray(data.tools) ? data.tools : [];
    setRows(nextRows);
    setLog(Array.isArray(data.log) ? data.log : []);
    return nextRows;
  }

  function maybeSelect(row: AdminToolRow) {
    if (row.id === selectedId) return;
    if (dirty && !window.confirm('Discard the unsaved edits to this draft?')) return;
    selectRow(row);
    setUrlNotes([]);
  }

  function setField<K extends keyof ToolRecord>(key: K, value: ToolRecord[K]) {
    setDraft((current) => (current ? { ...current, [key]: value } : current));
  }

  async function run(body: Record<string, unknown>, message: string) {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const data = await api(body);
      const list = await reloadList();
      if (data?.tool) {
        const row = list.find((item) => item.id === data.tool.id);
        if (row) selectRow(row, data.tool.draft ?? data.tool.published ?? row.draft);
      }
      onNotify(message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The action failed.');
    } finally {
      setBusy(false);
    }
  }

  async function createBlank(kind: ToolKind) {
    setUrlNotes([]);
    await run({ action: 'create', kind }, kind === 'business-solution' ? 'New solution draft created.' : 'New free-tool draft created.');
  }

  async function refreshList() {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const list = await reloadList();
      if (selectedId) {
        const row = list.find((item) => item.id === selectedId);
        if (!row) clearSelection();
        else if (!dirty) selectRow(row, row.draft);
      }
      onNotify('Registry refreshed.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not refresh.');
    } finally {
      setBusy(false);
    }
  }

  async function createFromUrl() {
    const url = urlInput.trim();
    if (!url || busy) return;
    setBusy(true);
    setError('');
    try {
      const inspected = await api({ action: 'inspect-url', url, kind: inspectKind });
      const created = await api({ action: 'create', kind: inspected.draft?.kind ?? inspectKind, draft: inspected.draft });
      const list = await reloadList();
      const row = list.find((item) => item.id === created.tool.id);
      if (row) selectRow(row, created.tool.draft);
      setUrlNotes(Array.isArray(inspected.notes) ? inspected.notes : []);
      setUrlInput('');
      onNotify('Draft created from the URL. Review every field before saving or publishing.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not inspect that URL.');
    } finally {
      setBusy(false);
    }
  }

  async function openPreview() {
    if (!draft || busy) return;
    const win = window.open('about:blank', '_blank');
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/admin/tools/preview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminKey}` },
        body: JSON.stringify({ tool: draft }),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(typeof data.error === 'string' ? data.error : `Preview failed (${response.status}).`);
      }
      const html = await response.text();
      const blobUrl = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }));
      if (win) win.location.href = blobUrl;
      else window.open(blobUrl, '_blank');
      window.setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000);
      onNotify('Preview opened in a new tab (not published).');
    } catch (err) {
      if (win) win.close();
      setError(err instanceof Error ? err.message : 'Could not build the preview.');
    } finally {
      setBusy(false);
    }
  }

  async function deleteArchived(id: string) {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await api({ action: 'delete', id });
      if (selectedId === id) clearSelection();
      await reloadList();
      setConfirm(null);
      onNotify('Archived record deleted. The snapshot remains in the change log.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete that record.');
    } finally {
      setBusy(false);
    }
  }

  function updateChips(value: string) {
    setText((current) => ({ ...current, chips: value }));
    setField(
      'chips',
      value
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean)
        .slice(0, 4),
    );
  }

  function updateLines(key: 'inputs' | 'outputs', value: string) {
    setText((current) => ({ ...current, [key]: value }));
    setField(
      key,
      value
        .split(/\r?\n/)
        .map((item) => item.trim())
        .filter(Boolean)
        .slice(0, 12),
    );
  }

  function updateFeature(index: number, patch: Partial<ToolRecord['features'][number]>) {
    if (!draft) return;
    setField(
      'features',
      draft.features.map((feature, i) => (i === index ? { ...feature, ...patch } : feature)),
    );
  }

  function addFeature() {
    if (!draft || draft.features.length >= 12) return;
    setField('features', [...draft.features, { name: '', description: '' }]);
  }

  function removeFeature(index: number) {
    if (!draft) return;
    setField(
      'features',
      draft.features.filter((_, i) => i !== index),
    );
  }

  function updateChild(index: number, patch: Partial<ToolRecord['children'][number]>) {
    if (!draft) return;
    setField(
      'children',
      draft.children.map((child, i) => (i === index ? { ...child, ...patch } : child)),
    );
  }

  function addChild() {
    if (!draft || draft.children.length >= 12) return;
    setField('children', [...draft.children, { name: '', description: '', url: '', icon: '' }]);
  }

  function removeChild(index: number) {
    if (!draft) return;
    setField(
      'children',
      draft.children.filter((_, i) => i !== index),
    );
  }

  const problems = draft ? publishProblems(normalizeTool(draft)) : [];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-xl font-semibold text-[#E8DFC8]">Tools &amp; business solutions</h3>
          <p className="mt-1 max-w-[76ch] text-xs leading-relaxed text-[#9E9482]">
            One registry drives <code>/tools/</code>, <code>/solutions/</code>, <code>/tools.json</code>,{' '}
            <code>/llms.txt</code> and the agent files. Drafts and archived records stay off every public page and
            agent file until you publish. Every action is logged; a previously live version stays public while a draft
            is being edited.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={primaryBtn} disabled={busy} onClick={() => void createBlank('free-tool')}>
            <Plus className="h-3.5 w-3.5" aria-hidden="true" /> <span>New free tool</span>
          </button>
          <button type="button" className={smallBtn} disabled={busy} onClick={() => void createBlank('business-solution')}>
            <Plus className="h-3.5 w-3.5" aria-hidden="true" /> <span>New solution</span>
          </button>
          <button type="button" className={smallBtn} disabled={busy} onClick={() => void refreshList()}>
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" /> <span>Refresh</span>
          </button>
        </div>
      </div>

      <div className="space-y-2 rounded-lg border border-[#222732] bg-[#080808] p-4">
        <div className="flex flex-wrap items-end gap-2">
          <label className="min-w-[220px] flex-1">
            <span className={labelCls}>Draft from a public URL</span>
            <input
              type="url"
              value={urlInput}
              onChange={(event) => setUrlInput(event.target.value)}
              placeholder="https://example.com/tool or GitHub repository"
              className={inputCls}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  void createFromUrl();
                }
              }}
            />
          </label>
          <label className="w-full sm:w-44">
            <span className={labelCls}>Kind</span>
            <select
              value={inspectKind}
              onChange={(event) => setInspectKind(event.target.value as ToolKind)}
              className={inputCls}
            >
              <option value="free-tool">Free tool</option>
              <option value="business-solution">Business solution</option>
            </select>
          </label>
          <button type="button" className={smallBtn} disabled={busy || !urlInput.trim()} onClick={() => void createFromUrl()}>
            <Link2 className="h-3.5 w-3.5" aria-hidden="true" /> <span>Draft from URL</span>
          </button>
        </div>
        <p className="text-[11px] leading-relaxed text-[#8B949E]">
          Server-side metadata only: public https hosts, up to 3 redirects, 200 KB maximum, 7-second timeout. The fetched
          page is untrusted reference — nothing is published or saved as live until you review it, save and publish.
        </p>
        {urlNotes.length > 0 && (
          <ul className="space-y-1 rounded-md border border-[#4A3F20] bg-[#14120D] p-3 text-[11px] leading-relaxed text-[#E3C072]">
            {urlNotes.map((note) => (
              <li key={note}>• {note}</li>
            ))}
          </ul>
        )}
      </div>

      {error && (
        <div role="alert" className="rounded-md border border-[#7A2230] bg-[#2A0F14] px-3 py-2 text-xs leading-relaxed text-[#FFB4BC]">
          {error}
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,290px)_minmax(0,1fr)]">
        <div className="overflow-hidden rounded-lg border border-[#222732] bg-[#080808]">
          <div className="flex items-center justify-between border-b border-[#1E232E] px-3 py-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[#9E9482]">
            <span>{rows.length} records</span>
            <span>{rows.filter((row) => row.status === 'live').length} live</span>
          </div>
          {initializing ? (
            <p className="p-4 text-xs text-[#9E9482]">Loading the registry…</p>
          ) : rows.length === 0 ? (
            <p className="p-4 text-xs leading-relaxed text-[#9E9482]">
              No records yet. Create a free tool or business solution above. Run <code>db/003_tool_registry.sql</code> if
              this is a fresh database.
            </p>
          ) : (
            <ul className="divide-y divide-[#1E232E]">
              {rows.map((row) => (
                <li key={row.id}>
                  <button
                    type="button"
                    onClick={() => maybeSelect(row)}
                    className={`block w-full cursor-pointer px-3 py-2.5 text-left transition-colors hover:bg-[#0D1117] ${
                      selectedId === row.id ? 'bg-[#111924]' : ''
                    }`}
                  >
                    <span className="flex items-start justify-between gap-2">
                      <span className="min-w-0 truncate text-sm font-medium text-[#E8DFC8]">
                        {row.draft.name || 'Untitled draft'}
                      </span>
                      <span
                        className={`shrink-0 rounded-full border px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider ${statusBadgeClass(row.status)}`}
                      >
                        {STATUS_LABELS[row.status]}
                      </span>
                    </span>
                    <span className="mt-0.5 block truncate font-mono text-[10px] text-[#8B949E]">
                      {row.draft.kind === 'business-solution' ? '/solutions/' : '/tools/'}
                      {row.draft.slug || '—'}/
                    </span>
                    <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] text-[#8B949E]">
                      <span>{KIND_LABELS[row.draft.kind]}</span>
                      <span>· {availabilityLabel(row.draft)}</span>
                      {row.status === 'live' && row.dirty && <span className="text-[#E3B341]">· draft changes waiting</span>}
                      {row.draft.agentPublishable === false && <span>· hidden from agents</span>}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="min-w-0 rounded-lg border border-[#222732] bg-[#080808] p-4">
          {!draft || !selectedRow ? (
            <div className="py-12 text-center text-sm leading-relaxed text-[#9E9482]">
              Select a record on the left, or create a new free tool or business solution.
              <span className="mt-1 block text-xs">Published free tools appear on /tools/ and in the signed /tools.json; published solutions appear on /solutions/.</span>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#1E232E] pb-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="font-display text-lg font-semibold text-[#E8DFC8]">
                      {draft.name || 'Untitled draft'}
                    </h4>
                    <span
                      className={`rounded-full border px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider ${statusBadgeClass(selectedRow.status)}`}
                    >
                      {STATUS_LABELS[selectedRow.status]}
                    </span>
                    {dirty && <span className="text-[10px] font-medium text-[#E3B341]">Unsaved edits</span>}
                  </div>
                  <p className="mt-0.5 max-w-[64ch] text-[11px] leading-relaxed text-[#8B949E]">
                    {selectedRow.status === 'live'
                      ? dirty
                        ? 'The live page keeps the published version until you press “Publish changes”.'
                        : 'Published live on the website and in the agent files.'
                      : selectedRow.status === 'draft'
                        ? 'Draft — hidden from every public page and agent file until published.'
                        : 'Archived — removed from public pages; kept here and in the change log.'}
                    {selectedRow.updatedAt ? ` Last saved ${selectedRow.updatedAt} UTC.` : ''}
                    {selectedRow.publishedAt ? ` Published ${selectedRow.publishedAt}.` : ''}
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {selectedRow.status !== 'archived' && (
                    <>
                      <button type="button" className={smallBtn} disabled={busy} onClick={() => void openPreview()}>
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" /> <span>Preview</span>
                      </button>
                      <button
                        type="button"
                        className={smallBtn}
                        disabled={busy || !dirty}
                        onClick={() => void run({ action: 'save', id: selectedRow.id, tool: draft }, 'Draft saved.')}
                      >
                        <Save className="h-3.5 w-3.5" aria-hidden="true" /> <span>Save draft</span>
                      </button>
                      <button
                        type="button"
                        className={primaryBtn}
                        disabled={busy || (selectedRow.status === 'live' && !dirty)}
                        onClick={() =>
                          void run(
                            { action: 'publish', id: selectedRow.id, tool: draft },
                            selectedRow.status === 'live' ? 'Changes published live.' : 'Published live. Public pages and agent files now include it.',
                          )
                        }
                      >
                        <UploadCloud className="h-3.5 w-3.5" aria-hidden="true" />{' '}
                        <span>{selectedRow.status === 'live' ? 'Publish changes' : 'Publish'}</span>
                      </button>
                    </>
                  )}
                  {selectedRow.status === 'live' && (
                    <button
                      type="button"
                      className={smallBtn}
                      disabled={busy}
                      onClick={() => setConfirm({ action: 'unpublish', id: selectedRow.id })}
                    >
                      <Archive className="h-3.5 w-3.5" aria-hidden="true" /> <span>Unpublish</span>
                    </button>
                  )}
                  {selectedRow.status !== 'archived' && (
                    <button
                      type="button"
                      className={smallBtn}
                      disabled={busy}
                      onClick={() => void run({ action: 'duplicate', id: selectedRow.id }, 'Duplicated as a new draft.')}
                    >
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" /> <span>Duplicate</span>
                    </button>
                  )}
                  {selectedRow.status !== 'archived' && (
                    <>
                      <button
                        type="button"
                        className={smallBtn}
                        disabled={busy}
                        onClick={() => void run({ action: 'move', id: selectedRow.id, direction: 'up' }, 'Moved up in its list.')}
                        aria-label="Move up in its list"
                      >
                        <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className={smallBtn}
                        disabled={busy}
                        onClick={() => void run({ action: 'move', id: selectedRow.id, direction: 'down' }, 'Moved down in its list.')}
                        aria-label="Move down in its list"
                      >
                        <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className={smallBtn}
                        disabled={busy}
                        onClick={() => setConfirm({ action: 'archive', id: selectedRow.id })}
                      >
                        <Archive className="h-3.5 w-3.5" aria-hidden="true" /> <span>Archive</span>
                      </button>
                    </>
                  )}
                </div>
              </div>

              {confirm && confirm.id === selectedRow.id && (
                <div
                  role="alertdialog"
                  aria-label="Confirm destructive action"
                  className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#5A2020] bg-[#1A0D0F] p-3 text-xs leading-relaxed text-[#FFD7DA]"
                >
                  <span>
                    {confirm.action === 'delete'
                      ? 'Delete this archived record permanently? Its snapshot stays in the change log below.'
                      : confirm.action === 'archive'
                        ? 'Archive this record? It is removed from public pages and agent files immediately. The record and history are kept.'
                        : 'Unpublish this record? It is removed from public pages and agent files immediately. The draft stays saved here.'}
                  </span>
                  <span className="flex flex-wrap gap-2">
                    {confirm.action === 'delete' ? (
                      <button
                        type="button"
                        className={dangerBtn}
                        disabled={busy}
                        onClick={() => void deleteArchived(selectedRow.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" /> <span>Delete permanently</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        className={dangerBtn}
                        disabled={busy}
                        onClick={() => {
                          const action = confirm.action;
                          setConfirm(null);
                          if (action === 'archive') {
                            void run({ action: 'archive', id: selectedRow.id }, 'Archived. Removed from public pages and agent files.');
                          } else {
                            void run({ action: 'unpublish', id: selectedRow.id }, 'Unpublished. The draft stays saved here.');
                          }
                        }}
                      >
                        {confirm.action === 'archive' ? 'Confirm archive' : 'Confirm unpublish'}
                      </button>
                    )}
                    <button type="button" className={smallBtn} disabled={busy} onClick={() => setConfirm(null)}>
                      Cancel
                    </button>
                  </span>
                </div>
              )}

              {selectedRow.status === 'archived' ? (
                <div className="space-y-3 rounded-md border border-[#222732] bg-[#0D1117] p-3 text-xs leading-relaxed text-[#B8AE99]">
                  <p>
                    <strong className="text-[#E8DFC8]">{selectedRow.draft.name || 'Untitled'}</strong> is archived and not
                    visible anywhere public. Restore it as a draft to edit and publish again, or delete it permanently.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      className={primaryBtn}
                      disabled={busy}
                      onClick={() => void run({ action: 'restore', id: selectedRow.id }, 'Restored as a draft. Publish when ready.')}
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> <span>Restore as draft</span>
                    </button>
                    <button
                      type="button"
                      className={dangerBtn}
                      disabled={busy}
                      onClick={() => setConfirm({ action: 'delete', id: selectedRow.id })}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" /> <span>Delete permanently</span>
                    </button>
                  </div>
                </div>
              ) : (
                <form
                  className="space-y-5"
                  onSubmit={(event) => {
                    event.preventDefault();
                    if (!busy) {
                      void run({ action: 'save', id: selectedRow.id, tool: draft }, 'Draft saved.');
                    }
                  }}
                >
                  <div>
                    <p className={sectionTitle}>Identity</p>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="block">
                        <span className={labelCls}>Name (required)</span>
                        <input
                          type="text"
                          value={draft.name}
                          onChange={(event) => setField('name', event.target.value)}
                          placeholder="Bangka Studio"
                          className={inputCls}
                        />
                      </label>
                      <label className="block">
                        <span className={labelCls}>Slug (lowercase, hyphens; leave blank to build from the name)</span>
                        <input
                          type="text"
                          value={draft.slug}
                          onChange={(event) => setField('slug', event.target.value.toLowerCase())}
                          placeholder="bangka-studio"
                          className={`${inputCls} font-mono text-xs`}
                        />
                      </label>
                      <label className="block">
                        <span className={labelCls}>Kind (set when created)</span>
                        <select value={draft.kind} disabled className={`${inputCls} opacity-70`}>
                          <option value="free-tool">Free tool — /tools/&lt;slug&gt;/</option>
                          <option value="business-solution">Business solution — /solutions/&lt;slug&gt;/</option>
                        </select>
                      </label>
                      <label className="block">
                        <span className={labelCls}>Eyebrow / category label</span>
                        <input
                          type="text"
                          value={draft.eyebrow}
                          onChange={(event) => setField('eyebrow', event.target.value)}
                          placeholder="Editors · Accounting · Hospitality"
                          className={inputCls}
                        />
                      </label>
                    </div>
                    <div className="mt-3 grid gap-3">
                      <label className="block">
                        <span className={labelCls}>Tagline (one plain sentence)</span>
                        <input
                          type="text"
                          value={draft.tagline}
                          onChange={(event) => setField('tagline', event.target.value)}
                          className={inputCls}
                        />
                      </label>
                      <label className="block">
                        <span className={labelCls}>Description (full page copy; blank lines separate paragraphs)</span>
                        <textarea
                          rows={4}
                          value={draft.description}
                          onChange={(event) => setField('description', event.target.value)}
                          className={inputCls}
                        />
                      </label>
                    </div>
                    <div className="mt-3 grid gap-3 sm:grid-cols-3">
                      <label className="block">
                        <span className={labelCls}>Button label (blank = “Open {draft.name || 'name'}”)</span>
                        <input
                          type="text"
                          value={draft.ctaLabel}
                          onChange={(event) => setField('ctaLabel', event.target.value)}
                          placeholder="Get free access"
                          className={inputCls}
                        />
                      </label>
                      <label className="block">
                        <span className={labelCls}>Chips (comma separated, up to 4)</span>
                        <input
                          type="text"
                          value={text.chips}
                          onChange={(event) => updateChips(event.target.value)}
                          placeholder="Runs in your browser, No account"
                          className={inputCls}
                        />
                      </label>
                      <label className="block">
                        <span className={labelCls}>Highlight figure (optional)</span>
                        <input
                          type="text"
                          value={draft.highlight}
                          onChange={(event) => setField('highlight', event.target.value)}
                          placeholder="96 tools · 3 editors"
                          className={inputCls}
                        />
                      </label>
                    </div>
                  </div>

                  <div>
                    <p className={sectionTitle}>Links, icon &amp; media</p>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="block">
                        <span className={labelCls}>Launch URL (https://…; required for free tools to publish)</span>
                        <input
                          type="url"
                          value={draft.url}
                          onChange={(event) => setField('url', event.target.value)}
                          placeholder="https://studio.palawancollective.com/"
                          className={`${inputCls} font-mono text-xs`}
                        />
                      </label>
                      <label className="block">
                        <span className={labelCls}>Icon / illustration path (e.g. /assets/tools/free-tools.webp)</span>
                        <input
                          type="text"
                          value={draft.icon}
                          onChange={(event) => setField('icon', event.target.value)}
                          placeholder="/assets/tools/free-tools.webp"
                          className={`${inputCls} font-mono text-xs`}
                        />
                      </label>
                    </div>
                    {draft.icon && (
                      <div className="mt-2 flex items-center gap-3 text-[11px] text-[#8B949E]">
                        <img
                          src={draft.icon}
                          alt=""
                          className="h-12 w-12 rounded object-cover"
                          onError={(event) => {
                            event.currentTarget.style.display = 'none';
                          }}
                        />
                        <span>Icon preview (local paths are served from /assets; the page falls back gracefully if missing).</span>
                      </div>
                    )}
                  </div>

                  <div>
                    <p className={sectionTitle}>Access, pricing &amp; setup</p>
                    <div className="grid gap-3 sm:grid-cols-3">
                      <label className="block">
                        <span className={labelCls}>Access</span>
                        <select
                          value={draft.access}
                          disabled={draft.kind === 'free-tool'}
                          onChange={(event) => setField('access', event.target.value as ToolAccess)}
                          className={`${inputCls} disabled:opacity-70`}
                        >
                          {TOOL_ACCESS.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="block">
                        <span className={labelCls}>Availability</span>
                        <select
                          value={draft.availability}
                          onChange={(event) => setField('availability', event.target.value as ToolAvailability)}
                          className={inputCls}
                        >
                          {TOOL_AVAILABILITY.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="block">
                        <span className={labelCls}>Setup</span>
                        <select
                          value={draft.setupType}
                          onChange={(event) => setField('setupType', event.target.value as SetupType)}
                          className={inputCls}
                        >
                          {SETUP_TYPES.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>

                    {draft.access === 'paid' && (
                      <div className="mt-3 grid gap-3 rounded-md border border-[#222732] bg-[#0D1117] p-3 sm:grid-cols-[1fr_110px_150px_auto]">
                        <label className="block">
                          <span className={labelCls}>Price amount</span>
                          <input
                            type="number"
                            min={0}
                            step="0.01"
                            value={draft.priceAmount ?? ''}
                            onChange={(event) =>
                              setField('priceAmount', event.target.value === '' ? null : Number(event.target.value))
                            }
                            className={inputCls}
                          />
                        </label>
                        <label className="block">
                          <span className={labelCls}>Currency</span>
                          <select
                            value={draft.priceCurrency}
                            onChange={(event) => setField('priceCurrency', event.target.value as CurrencyCode)}
                            className={inputCls}
                          >
                            {CURRENCIES.map((currency) => (
                              <option key={currency} value={currency}>
                                {currency}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="block">
                          <span className={labelCls}>Period</span>
                          <select
                            value={draft.pricePeriod}
                            onChange={(event) => setField('pricePeriod', event.target.value as PricePeriod)}
                            className={inputCls}
                          >
                            {PRICE_PERIODS.map((option) => (
                              <option key={option.value} value={option.value}>
                                {option.label}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="flex items-end gap-2 pb-2 text-xs text-[#E8DFC8]">
                          <input
                            type="checkbox"
                            checked={draft.priceApproved}
                            onChange={(event) => setField('priceApproved', event.target.checked)}
                            className={checkCls}
                          />
                          <span>Approved to show publicly</span>
                        </label>
                      </div>
                    )}
                    {(draft.setupType === 'fixed' || draft.setupType === 'from') && (
                      <div className="mt-3 grid gap-3 rounded-md border border-[#222732] bg-[#0D1117] p-3 sm:grid-cols-[1fr_110px_auto]">
                        <label className="block">
                          <span className={labelCls}>Setup amount</span>
                          <input
                            type="number"
                            min={0}
                            step="0.01"
                            value={draft.setupAmount ?? ''}
                            onChange={(event) =>
                              setField('setupAmount', event.target.value === '' ? null : Number(event.target.value))
                            }
                            className={inputCls}
                          />
                        </label>
                        <label className="block">
                          <span className={labelCls}>Currency</span>
                          <select
                            value={draft.setupCurrency}
                            onChange={(event) => setField('setupCurrency', event.target.value as CurrencyCode)}
                            className={inputCls}
                          >
                            {CURRENCIES.map((currency) => (
                              <option key={currency} value={currency}>
                                {currency}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="flex items-end gap-2 pb-2 text-xs text-[#E8DFC8]">
                          <input
                            type="checkbox"
                            checked={draft.setupApproved}
                            onChange={(event) => setField('setupApproved', event.target.checked)}
                            className={checkCls}
                          />
                          <span>Approved to show publicly</span>
                        </label>
                      </div>
                    )}
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      <label className="block">
                        <span className={labelCls}>Pricing note (optional plain text)</span>
                        <input
                          type="text"
                          value={draft.priceNote}
                          onChange={(event) => setField('priceNote', event.target.value)}
                          className={inputCls}
                        />
                      </label>
                      <div className="grid grid-cols-2 gap-3">
                        <label className="block">
                          <span className={labelCls}>Version</span>
                          <input
                            type="text"
                            value={draft.version}
                            onChange={(event) => setField('version', event.target.value)}
                            className={inputCls}
                          />
                        </label>
                        <label className="block">
                          <span className={labelCls}>Sort order</span>
                          <input
                            type="number"
                            value={draft.sortOrder}
                            onChange={(event) => {
                              const value = Number(event.target.value);
                              if (Number.isFinite(value)) setField('sortOrder', value);
                            }}
                            className={inputCls}
                          />
                        </label>
                      </div>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#E8DFC8]">
                      <label className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={draft.agentPublishable}
                          onChange={(event) => setField('agentPublishable', event.target.checked)}
                          className={checkCls}
                        />
                        <span>Include in agent files (/tools.json, /llms.txt, /mcp.json, sitemap)</span>
                      </label>
                      <span className="text-[11px] text-[#8B949E]">
                        Public price: {draft.access === 'free' ? 'Free' : draft.access === 'paid' && !draft.priceApproved ? 'hidden until approved (shows “Request a quote”)' : draft.access === 'paid' ? 'amount shown when approved' : 'Request a quote'}
                        {' · '}Last updated: {draft.lastUpdated || 'set when saved'}
                      </span>
                    </div>
                  </div>

                  <div>
                    <p className={sectionTitle}>Features / what it does</p>
                    <div className="space-y-2">
                      {draft.features.map((feature, index) => (
                        <div key={index} className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.7fr)_auto]">
                          <input
                            type="text"
                            aria-label={`Feature ${index + 1} name`}
                            placeholder="Feature name"
                            value={feature.name}
                            onChange={(event) => updateFeature(index, { name: event.target.value })}
                            className={inputCls}
                          />
                          <input
                            type="text"
                            aria-label={`Feature ${index + 1} description`}
                            placeholder="Short description"
                            value={feature.description}
                            onChange={(event) => updateFeature(index, { description: event.target.value })}
                            className={inputCls}
                          />
                          <button
                            type="button"
                            aria-label={`Remove feature ${index + 1}`}
                            onClick={() => removeFeature(index)}
                            className="rounded-md border border-[#2D3340] px-2 text-xs text-[#9E9482] hover:border-[#D6001C] hover:text-[#FF8A8A] cursor-pointer"
                          >
                            ✕
                          </button>
                        </div>
                      ))}
                    </div>
                    <button
                      type="button"
                      className={`${smallBtn} mt-2`}
                      disabled={draft.features.length >= 12}
                      onClick={addFeature}
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" /> <span>Add feature</span>
                    </button>
                  </div>

                  <div>
                    <p className={sectionTitle}>Children / included parts (e.g. the editors inside Bangka Studio)</p>
                    <div className="space-y-2">
                      {draft.children.map((child, index) => (
                        <div key={index} className="space-y-2 rounded-md border border-[#222732] bg-[#0D1117] p-2.5">
                          <div className="grid gap-2 sm:grid-cols-2">
                            <input
                              type="text"
                              aria-label={`Child ${index + 1} name`}
                              placeholder="Name (Binturong · PhotoCraft)"
                              value={child.name}
                              onChange={(event) => updateChild(index, { name: event.target.value })}
                              className={inputCls}
                            />
                            <input
                              type="text"
                              aria-label={`Child ${index + 1} description`}
                              placeholder="Short description"
                              value={child.description}
                              onChange={(event) => updateChild(index, { description: event.target.value })}
                              className={inputCls}
                            />
                          </div>
                          <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
                            <input
                              type="url"
                              aria-label={`Child ${index + 1} URL`}
                              placeholder="https://…"
                              value={child.url ?? ''}
                              onChange={(event) => updateChild(index, { url: event.target.value })}
                              className={`${inputCls} font-mono text-xs`}
                            />
                            <input
                              type="text"
                              aria-label={`Child ${index + 1} icon`}
                              placeholder="/assets/tools/binturong.webp"
                              value={child.icon ?? ''}
                              onChange={(event) => updateChild(index, { icon: event.target.value })}
                              className={`${inputCls} font-mono text-xs`}
                            />
                            <button
                              type="button"
                              aria-label={`Remove child ${index + 1}`}
                              onClick={() => removeChild(index)}
                              className="rounded-md border border-[#2D3340] px-2 text-xs text-[#9E9482] hover:border-[#D6001C] hover:text-[#FF8A8A] cursor-pointer"
                            >
                              ✕
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                    <button
                      type="button"
                      className={`${smallBtn} mt-2`}
                      disabled={draft.children.length >= 12}
                      onClick={addChild}
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" /> <span>Add child</span>
                    </button>
                  </div>

                  <div>
                    <p className={sectionTitle}>Inputs, outputs &amp; data handling</p>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="block">
                        <span className={labelCls}>What you give it (one per line)</span>
                        <textarea
                          rows={3}
                          value={text.inputs}
                          onChange={(event) => updateLines('inputs', event.target.value)}
                          className={inputCls}
                        />
                      </label>
                      <label className="block">
                        <span className={labelCls}>What you get back (one per line)</span>
                        <textarea
                          rows={3}
                          value={text.outputs}
                          onChange={(event) => updateLines('outputs', event.target.value)}
                          className={inputCls}
                        />
                      </label>
                    </div>
                    <label className="mt-3 block">
                      <span className={labelCls}>How data is handled (plain, honest statements only)</span>
                      <textarea
                        rows={3}
                        value={draft.dataHandling}
                        onChange={(event) => setField('dataHandling', event.target.value)}
                        className={inputCls}
                      />
                    </label>
                  </div>

                  <div className="space-y-2 rounded-md border border-[#222732] bg-[#0D1117] p-3">
                    <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#C4A35A]">Publish checklist</p>
                    {problems.length === 0 ? (
                      <p className="text-xs text-[#9BD6A8]">Ready to publish — required fields are valid. Publishing still checks slug uniqueness against live pages.</p>
                    ) : (
                      <ul className="list-disc space-y-1 pl-4 text-xs text-[#E3C072]">
                        {problems.map((problem) => (
                          <li key={problem}>{problem}</li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#222732] pt-3">
                    <p className="max-w-[56ch] text-[11px] leading-relaxed text-[#8B949E]">
                      Saving keeps this as a draft. Live pages and agent files change only when you press Publish (or
                      Publish changes). Previews open in a new tab and are marked noindex.
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        className={smallBtn}
                        disabled={busy || !dirty}
                        onClick={() => void run({ action: 'save', id: selectedRow.id, tool: draft }, 'Draft saved.')}
                      >
                        <Save className="h-3.5 w-3.5" aria-hidden="true" /> <span>Save draft</span>
                      </button>
                      <button
                        type="button"
                        className={primaryBtn}
                        disabled={busy || (selectedRow.status === 'live' && !dirty)}
                        onClick={() =>
                          void run(
                            { action: 'publish', id: selectedRow.id, tool: draft },
                            selectedRow.status === 'live' ? 'Changes published live.' : 'Published live. Public pages and agent files now include it.',
                          )
                        }
                      >
                        <UploadCloud className="h-3.5 w-3.5" aria-hidden="true" />{' '}
                        <span>{selectedRow.status === 'live' ? 'Publish changes' : 'Publish'}</span>
                      </button>
                    </div>
                  </div>
                </form>
              )}
            </div>
          )}
        </div>
      </div>

      <details className="rounded-lg border border-[#222732] bg-[#080808] p-4" open>
        <summary className="cursor-pointer text-sm text-[#E8DFC8]">
          Change log <span className="text-xs text-[#8B949E]">({log.length} latest entries)</span>
        </summary>
        {log.length === 0 ? (
          <p className="mt-3 text-xs text-[#8B949E]">No changes recorded yet.</p>
        ) : (
          <ul className="mt-3 max-h-64 space-y-1.5 overflow-y-auto pr-1 font-mono text-[11px] leading-relaxed text-[#B8AE99]">
            {log.map((entry) => (
              <li key={entry.id} className="flex flex-wrap gap-x-2 border-b border-[#141922] pb-1.5">
                <span className="text-[#8B949E]">{entry.createdAt}</span>
                <span className="text-[#C4A35A]">{entry.action}</span>
                <span className="text-[#8B949E]">[{entry.actor}]</span>
                <span className="min-w-0 break-words">{entry.summary || entry.toolId}</span>
              </li>
            ))}
          </ul>
        )}
      </details>
    </div>
  );
}
