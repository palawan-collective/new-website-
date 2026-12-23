import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Check, ImagePlus, Pencil, Trash2, X } from 'lucide-react';
import {
  announceDailyNotesUpdated,
  buildStoryFromDailyNote,
  deleteDailyNote,
  optimizeDailyPhoto,
  publishDailyNote,
  readDailyNotes,
  type DailyNote,
} from '../data/dailyNotes';
import { promoteDailyNoteToStory, readServerStories } from '../data/storyBackend';

interface Props {
  adminKey: string;
  onNotify: (message: string) => void;
  /** Called after a daily note has also been published as a Field Notes story. */
  onStoryChanged?: () => Promise<void> | void;
}

interface PhotoSlot {
  key: string;
  url: string;
  /** Existing photo already stored on the note. */
  id?: string;
  /** New file waiting to be optimised and uploaded on save. */
  file?: File;
}

const MAX_PHOTOS = 6;

const LOCATION_STORAGE_KEY = 'merqato-daily-location';

const todayInManila = () =>
  new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Manila' }).format(new Date());

const prettyDate = (date: string) =>
  new Intl.DateTimeFormat('en', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' })
    .format(new Date(`${date}T12:00:00Z`));

const prettyTime = (iso: string) =>
  new Intl.DateTimeFormat('en', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Manila' })
    .format(new Date(iso));

export const DailyNoteAdminTab: React.FC<Props> = ({ adminKey, onNotify, onStoryChanged }) => {
  const [notes, setNotes] = useState<DailyNote[]>([]);
  const [toStory, setToStory] = useState(false);
  const [storyTitle, setStoryTitle] = useState('');
  const [body, setBody] = useState('');
  const [location, setLocation] = useState(() => {
    try { return localStorage.getItem(LOCATION_STORAGE_KEY) ?? 'El Nido, Palawan'; } catch { return 'El Nido, Palawan'; }
  });
  const [date, setDate] = useState(todayInManila);
  const [editing, setEditing] = useState<DailyNote | null>(null);
  const [photos, setPhotos] = useState<PhotoSlot[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const fileInput = useRef<HTMLInputElement>(null);

  const reload = useCallback(async () => {
    try {
      setNotes(await readDailyNotes(30));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not load notes.');
    }
  }, []);

  useEffect(() => { if (adminKey) void reload(); }, [adminKey, reload]);

  const resetForm = () => {
    setEditing(null);
    setToStory(false);
    setStoryTitle('');
    setBody('');
    setDate(todayInManila());
    setPhotos([]);
    setStatus('');
    setError('');
    if (fileInput.current) fileInput.current.value = '';
  };

  const startEdit = (note: DailyNote) => {
    setEditing(note);
    setToStory(false);
    setStoryTitle('');
    setBody(note.body);
    setDate(note.date);
    setLocation(note.location || location);
    const urls = note.photos?.length ? note.photos : note.photoUrl ? [note.photoUrl] : [];
    setPhotos(
      urls.map((url, index) => ({
        key: note.photoIds?.[index] ?? url,
        url,
        id: note.photoIds?.[index],
      })),
    );
    setStatus('');
    setError('');
    if (fileInput.current) fileInput.current.value = '';
  };

  const pickPhotos = (files: File[]) => {
    setError('');
    if (!files.length) return;
    const room = MAX_PHOTOS - photos.length;
    if (room <= 0) {
      setError(`A note can hold ${MAX_PHOTOS} photos. Remove one first.`);
      return;
    }
    const chosen = files.filter((file) => file.type.startsWith('image/')).slice(0, room);
    if (!chosen.length) {
      setError('Choose image files.');
      return;
    }
    if (files.length > room) setError(`Added ${room} photo${room === 1 ? '' : 's'} — the limit is ${MAX_PHOTOS}.`);
    setPhotos((current) => [
      ...current,
      ...chosen.map((file) => ({
        key: `${file.name}-${file.lastModified}-${Math.random().toString(36).slice(2, 8)}`,
        url: URL.createObjectURL(file),
        file,
      })),
    ]);
  };

  const removePhotoAt = (index: number) => {
    setPhotos((current) => current.filter((_, itemIndex) => itemIndex !== index));
    if (fileInput.current) fileInput.current.value = '';
  };

  const saveNote = async () => {
    if (toStory && !storyTitle.trim()) {
      setError('Add a title for the Field Notes story.');
      return;
    }
    setBusy(true);
    setError('');
    setStatus('Saving…');
    try {
      const photoPayload = [];
      for (const slot of photos) {
        if (slot.id) { photoPayload.push({ id: slot.id }); continue; }
        if (slot.file) {
          const optimized = await optimizeDailyPhoto(slot.file);
          photoPayload.push(optimized);
        }
      }
      const saved = await publishDailyNote({ body, location, date, photos: photoPayload }, adminKey);
      try { localStorage.setItem(LOCATION_STORAGE_KEY, location); } catch { /* optional */ }
      let movedStoryTitle = '';
      if (toStory) {
        setStatus('Moving the note to Field Notes…');
        const existing = await readServerStories(adminKey);
        const nextIssue = Math.max(0, ...existing.map((story) => Number(story.issueNumber.match(/\d+/)?.[0] ?? 0))) + 1;
        const story = buildStoryFromDailyNote(
          saved,
          storyTitle,
          `N° ${String(nextIssue).padStart(2, '0')}`,
          existing.map((item) => item.id),
        );
        const promoted = await promoteDailyNoteToStory(saved.id, story, adminKey, true);
        movedStoryTitle = promoted.story.title;
        try { await onStoryChanged?.(); } catch { /* saved; the timeline refreshes on next load */ }
      }
      announceDailyNotesUpdated();
      await reload();
      onNotify(movedStoryTitle ? 'Daily note moved to Field Notes as a story.' : 'Daily note published.');
      resetForm();
      setStatus(movedStoryTitle
        ? `Moved to Field Notes as “${movedStoryTitle}” — it is no longer in Daily notes.`
        : 'Published. The homepage band is updated.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not publish the note.');
      setStatus('');
    } finally {
      setBusy(false);
    }
  };

  const publish = async () => {
    if (!body.trim()) { setError('Write the note first.'); return; }
    await saveNote();
  };

  const remove = async (note: DailyNote) => {
    if (!window.confirm(`Delete the note from ${prettyDate(note.date)}? This cannot be undone.`)) return;
    setBusy(true);
    setError('');
    try {
      await deleteDailyNote(note.id, adminKey);
      announceDailyNotesUpdated();
      if (editing?.id === note.id) resetForm();
      await reload();
      onNotify('Daily note deleted.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not delete the note.');
    } finally {
      setBusy(false);
    }
  };

  const field = 'w-full rounded-md border border-[#2D3340] bg-[#080808] px-3 py-2.5 text-sm text-[#E8DFC8] placeholder:text-[#6B7280] focus:outline-none focus:ring-2 focus:ring-[#C4A35A]/60';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h3 className="font-display text-xl font-semibold text-[#E8DFC8]">Daily note</h3>
          <p className="mt-1 text-sm text-[#9E9482]">
            Three to five sentences, written in the first person. Shows directly under the header.
          </p>
        </div>
        <button
          type="button"
          onClick={resetForm}
          className="rounded-md border border-[#2D3340] px-3 py-2 text-xs font-medium text-[#E8DFC8] hover:border-[#C4A35A] cursor-pointer"
        >
          New entry
        </button>
      </div>

      <div className="space-y-4 rounded-lg border border-[#262B36] bg-[#0D1117] p-4 sm:p-5">
        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
          <label className="block text-xs font-medium text-[#9E9482]">
            Date
            <input type="date" value={date} onChange={(event) => setDate(event.target.value)} className={`mt-1.5 ${field}`} />
          </label>
          <label className="block text-xs font-medium text-[#9E9482]">
            Where you are
            <input
              type="text"
              value={location}
              maxLength={120}
              onChange={(event) => setLocation(event.target.value)}
              placeholder="El Nido, Palawan"
              className={`mt-1.5 ${field}`}
            />
          </label>
        </div>

        <label className="block text-xs font-medium text-[#9E9482]">
          Note
          <textarea
            value={body}
            onChange={(event) => setBody(event.target.value)}
            rows={7}
            maxLength={4000}
            placeholder="What you worked on today, in plain words."
            className={`mt-1.5 resize-y leading-relaxed ${field}`}
          />
        </label>
        <p className="text-right text-[11px] text-[#6B7280]">{body.length} / 4000</p>

        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <input
              ref={fileInput}
              type="file"
              accept="image/*"
              multiple
              onChange={(event) => pickPhotos(Array.from(event.target.files ?? []))}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInput.current?.click()}
              disabled={photos.length >= MAX_PHOTOS}
              className="inline-flex items-center gap-2 rounded-md border border-[#2D3340] px-3 py-2 text-xs font-medium text-[#E8DFC8] hover:border-[#C4A35A] disabled:opacity-50 cursor-pointer"
            >
              <ImagePlus className="h-3.5 w-3.5" />
              {photos.length ? 'Add more photos' : 'Add photos (optional)'}
            </button>
            <span className="text-[11px] text-[#6B7280]">
              {photos.length} of {MAX_PHOTOS} · pick several at once
            </span>
          </div>

          {photos.length > 0 && (
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {photos.map((slot, index) => (
                <li key={slot.key} className="relative overflow-hidden rounded-md border border-[#2D3340]">
                  <img src={slot.url} alt="" className="h-24 w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => removePhotoAt(index)}
                    aria-label={`Remove photo ${index + 1}`}
                    className="absolute right-1 top-1 rounded-full bg-[#080808]/80 p-1.5 text-[#FF6678] hover:bg-[#080808] cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                  <span className="absolute bottom-1 left-1 rounded bg-[#080808]/80 px-1.5 py-0.5 font-mono text-[10px] text-[#C4A35A]">
                    {index + 1}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="space-y-3 rounded-md border border-[#2D3340] bg-[#080808] p-3">
          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={toStory}
              disabled={busy}
              onChange={(event) => setToStory(event.target.checked)}
              className="mt-0.5 h-4 w-4 accent-[#C4A35A] cursor-pointer"
            />
            <span>
              <span className="block text-sm font-medium text-[#E8DFC8]">Move to Field Notes as a full story</span>
              <span className="mt-0.5 block text-xs text-[#9E9482]">
                Publishes this note and all its photos as a story dated today ({prettyDate(todayInManila())}), then removes it from Daily notes.
              </span>
            </span>
          </label>
          {toStory && (
            <label className="block text-xs font-medium text-[#9E9482]">
              Story title
              <input
                type="text"
                value={storyTitle}
                maxLength={140}
                disabled={busy}
                onChange={(event) => setStoryTitle(event.target.value)}
                placeholder="Give the story a title"
                className={`mt-1.5 ${field}`}
              />
            </label>
          )}
        </div>

        {error && <p role="alert" className="text-sm text-[#FF6678]">{error}</p>}
        {status && !error && <p className="text-sm text-[#9ED3A0]">{status}</p>}

        <div className="flex flex-wrap items-center gap-3 border-t border-[#262B36] pt-4">
          <button
            type="button"
            onClick={publish}
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-md bg-[#C4A35A] px-5 py-2.5 text-sm font-semibold text-[#080808] hover:bg-[#D2B36D] disabled:opacity-50 cursor-pointer"
          >
            <Check className="h-4 w-4" />
            {toStory
              ? (editing ? 'Update & move to story' : 'Publish & move to story')
              : (editing ? 'Update note' : 'Publish note')}
          </button>
          {editing && (
            <span className="text-xs text-[#9E9482]">
              Editing {prettyDate(editing.date)} — publishing replaces that day.
            </span>
          )}
        </div>
      </div>

      <div className="space-y-3">
        <h4 className="font-display text-base font-semibold text-[#E8DFC8]">Recent notes</h4>
        {notes.length === 0 && <p className="text-sm text-[#9E9482]">No notes published yet.</p>}
        <ul className="divide-y divide-[#262B36] rounded-lg border border-[#262B36] bg-[#0D1117]">
          {notes.map((note) => (
            <li key={note.id} className="flex items-start gap-3 p-3 sm:p-4">
              {(note.photos?.length || note.photoUrl) && (
                <img
                  src={note.photos?.[0] ?? note.photoUrl ?? ''}
                  alt=""
                  className="h-12 w-16 shrink-0 rounded border border-[#2D3340] object-cover"
                />
              )}
              <div className="min-w-0 flex-1">
                <p className="text-xs text-[#9E9482]">
                  {prettyDate(note.date)} · {prettyTime(note.publishedAt)}
                  {note.location ? ` · ${note.location}` : ''}
                </p>
                <p className="mt-1 line-clamp-2 text-sm text-[#D6CCB6]">{note.body}</p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => startEdit(note)}
                  aria-label={`Edit note from ${prettyDate(note.date)}`}
                  className="rounded p-2 text-[#9E9482] hover:text-[#C4A35A] cursor-pointer"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => remove(note)}
                  aria-label={`Delete note from ${prettyDate(note.date)}`}
                  className="rounded p-2 text-[#9E9482] hover:text-[#FF6678] cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};
