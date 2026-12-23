import type { StoryEntry } from '../types/site';

export interface DailyNote {
  id: string;
  date: string;
  body: string;
  location: string;
  /** Every photograph on this note, in display order. */
  photos: string[];
  /** Media keys for the same photographs, used when editing a note. */
  photoIds: string[];
  /** First photograph, kept for older callers. */
  photoUrl: string | null;
  publishedAt: string;
  updatedAt: string;
}

export interface DailyNotePhotoDraft {
  /** Keep an existing photo by its media key. */
  id?: string;
  /** Or upload a new one, already optimised to WebP. */
  mime?: string;
  bytes?: string;
}

export interface DailyNoteDraft {
  body: string;
  location: string;
  date?: string;
  photo?: { mime: string; bytes: string };
  photos?: DailyNotePhotoDraft[];
  removePhoto?: boolean;
}

export const DAILY_NOTES_UPDATED = 'merqato:daily-notes-updated';

function slugifyStoryTitle(value: string) {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 70)
    .replace(/-+$/g, '');
}

/** Build a Field Notes story from a daily note; the server attaches its photos. */
export function buildStoryFromDailyNote(
  note: DailyNote,
  title: string,
  issueNumber: string,
  existingIds: Iterable<string> = [],
): StoryEntry {
  const isoDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Manila' }).format(new Date());
  const paragraphs = note.body
    .split(/\n\s*\n/)
    .map((part) => part.trim())
    .filter(Boolean);
  const wordCount = paragraphs.join(' ').split(/\s+/).filter(Boolean).length;
  const firstParagraph = paragraphs[0] ?? note.body.trim();
  const summary = firstParagraph.length <= 180
    ? firstParagraph
    : firstParagraph.slice(0, 177).replace(/\s+\S*$/, '') + '…';
  const taken = new Set(existingIds);
  const base = slugifyStoryTitle(title) || `daily-note-${note.date}`;
  let id = base;
  for (let suffix = 2; taken.has(id); suffix += 1) {
    id = `${base.slice(0, 70)}-${suffix}`.slice(0, 100);
  }
  return {
    id,
    issueNumber,
    dateLabel: new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric', timeZone: 'UTC' })
      .format(new Date(`${isoDate}T00:00:00Z`)),
    isoDate,
    location: note.location.trim() || 'Palawan Island',
    era: 'Platform',
    category: 'merqato-platform',
    tags: ['field-note', 'merqato'],
    title: title.trim(),
    summary,
    readTime: `${Math.max(2, Math.ceil(wordCount / 160))} min read`,
    illustration: 'hospitality-ledger',
    pullQuote: '',
    paragraphs,
    bodyMarkdown: paragraphs.join('\n\n'),
    fieldNotes: [],
  };
}

async function readJson(result: Response) {
  const body = result.headers.get('content-type')?.includes('application/json')
    ? await result.json()
    : null;
  if (!result.ok || !body) throw new Error(body?.error ?? 'The daily note server is unavailable.');
  return body;
}

export async function readDailyNotes(limit = 14): Promise<DailyNote[]> {
  const result = await fetch(`/api/today?limit=${limit}`, { cache: 'no-store' });
  const body = await readJson(result);
  return Array.isArray(body.notes) ? body.notes : [];
}

export async function publishDailyNote(draft: DailyNoteDraft, key: string): Promise<DailyNote> {
  const result = await fetch('/api/today', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
    body: JSON.stringify(draft),
  });
  return (await readJson(result)).note;
}

export async function deleteDailyNote(id: string, key: string): Promise<void> {
  const result = await fetch('/api/today', {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
    body: JSON.stringify({ id }),
  });
  await readJson(result);
}

/** Resize and re-encode a photo to WebP so the stored note stays small. */
export async function optimizeDailyPhoto(file: File, maxEdge = 1600, quality = 0.82) {
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Image processing is unavailable in this browser.');
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const url = canvas.toDataURL('image/webp', quality);
    if (!url.startsWith('data:image/webp;base64,')) throw new Error('This browser cannot encode WebP photos.');
    return { mime: 'image/webp', bytes: url.split(',')[1] };
  } finally {
    bitmap.close();
  }
}

export function announceDailyNotesUpdated() {
  window.dispatchEvent(new Event(DAILY_NOTES_UPDATED));
}
