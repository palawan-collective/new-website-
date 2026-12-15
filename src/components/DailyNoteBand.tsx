import React, { useEffect, useState } from 'react';
import { ChevronDown, Maximize2, MapPin } from 'lucide-react';
import { PhotoLightbox } from './PhotoLightbox';
import {
  DAILY_NOTES_UPDATED,
  readDailyNotes,
  type DailyNote,
} from '../data/dailyNotes';

const dayLabel = (date: string) =>
  new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', timeZone: 'UTC' })
    .format(new Date(`${date}T12:00:00Z`))
    .toUpperCase();

const timeLabel = (iso: string) =>
  new Intl.DateTimeFormat('en', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Manila' })
    .format(new Date(iso))
    .toUpperCase();

function Dateline({ note }: { note: DailyNote }) {
  return (
    <p className="font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.2em] text-[#6D6456] dark:text-[#8F8674]">
      <span className="text-[#161513] dark:text-[#E8DFC8]">{dayLabel(note.date)}</span>
      <span aria-hidden="true"> · </span>
      {timeLabel(note.publishedAt)}
      {note.location && (
        <>
          <span aria-hidden="true"> · </span>
          <span>{note.location}</span>
        </>
      )}
    </p>
  );
}

function Paragraphs({ body }: { body: string }) {
  return (
    <div className="space-y-3 text-[16px] leading-[1.65] text-[#232019] sm:text-[17px] dark:text-[#D6CCB6]">
      {body
        .split(/\n{2,}/)
        .map((paragraph) => paragraph.trim())
        .filter(Boolean)
        .map((paragraph, index) => (
          <p key={index}>{paragraph}</p>
        ))}
    </div>
  );
}

export const DailyNoteBand: React.FC = () => {
  const [notes, setNotes] = useState<DailyNote[] | null>(null);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [zoomedPhoto, setZoomedPhoto] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const load = () => {
      readDailyNotes(9)
        .then((next) => { if (active) setNotes(next); })
        .catch(() => { if (active) setNotes([]); });
    };
    load();
    window.addEventListener(DAILY_NOTES_UPDATED, load);
    return () => {
      active = false;
      window.removeEventListener(DAILY_NOTES_UPDATED, load);
    };
  }, []);

  if (!notes?.length) return null;
  const [latest, ...previous] = notes;
  const paragraphs = latest.body.split(/\n{2,}/).map((part) => part.trim()).filter(Boolean);
  const isLongNote = latest.body.length > 700;
  const preview = paragraphs.slice(0, 2).join('\n\n');
  const photoList = latest.photos?.length ? latest.photos : latest.photoUrl ? [latest.photoUrl] : [];
  const photoAlt = (index: number) =>
    latest.location
      ? `Photograph ${index + 1} from ${latest.location}`
      : `Photograph ${index + 1} from this note`;

  return (
    <section
      aria-labelledby="today-note-heading"
      className="border-b border-t-[3px] border-[#DED5C3] border-t-[#D6001C] bg-[#EFE7D8] dark:border-[#1B1F28] dark:border-t-[#E60023] dark:bg-[#0B0E13]"
    >
      <div className="mx-auto max-w-[1200px] px-5 py-6 sm:px-8 sm:py-8">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 sm:mb-5">
          <h2
            id="today-note-heading"
            className="font-mono text-[10px] font-medium uppercase tracking-[0.22em] text-[#D6001C] dark:text-[#FF5369]"
          >
            What I&apos;m working on today
          </h2>
          <Dateline note={latest} />
        </div>

        <div>
          <div className="min-w-0 max-w-[68ch]">
            <Paragraphs body={isLongNote && !expanded ? preview : latest.body} />
            {isLongNote && (
              <button
                type="button"
                onClick={() => setExpanded((open) => !open)}
                aria-expanded={expanded}
                className="mt-4 inline-flex min-h-11 cursor-pointer items-center gap-1.5 text-sm font-medium text-[#D6001C] underline decoration-[#D6001C]/40 decoration-2 underline-offset-4 transition-colors hover:decoration-[#D6001C] dark:text-[#FF5369] dark:decoration-[#FF5369]/40 dark:hover:decoration-[#FF5369]"
              >
                {expanded ? 'Show less' : 'Read the whole note'}
                <ChevronDown className={`h-4 w-4 transition-transform ${expanded ? 'rotate-180' : ''}`} />
              </button>
            )}
            {latest.location && (
              <p className="mt-4 inline-flex items-center gap-1.5 text-xs text-[#6D6456] dark:text-[#8F8674]">
                <MapPin className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{latest.location}</span>
              </p>
            )}
          </div>

          {photoList.length > 0 && (
            <div
              className={`mt-6 grid max-w-[900px] gap-3 ${
                photoList.length === 1 ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'
              }`}
            >
              {photoList.map((src, index) => (
                <figure key={src} className="min-w-0">
                  <button
                    type="button"
                    onClick={() => setZoomedPhoto(src)}
                    aria-label={`Enlarge photograph ${index + 1}`}
                    className="group relative block w-full cursor-zoom-in overflow-hidden rounded-sm border border-[#D4CBB8] bg-[#F5F0E6] dark:border-[#222733] dark:bg-[#0B0E13]"
                  >
                    <img
                      src={src}
                      alt={photoAlt(index)}
                      loading="lazy"
                      decoding="async"
                      className="block h-auto max-h-[560px] w-full object-contain"
                    />
                    <span className="pointer-events-none absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-sm bg-[#080808]/70 px-2 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                      <Maximize2 className="h-3 w-3" />
                      Enlarge
                    </span>
                  </button>
                </figure>
              ))}
            </div>
          )}
        </div>

        {previous.length > 0 && (
          <div className="mt-6 border-t border-[#DED5C3] pt-4 dark:border-[#1B1F28]">
            <button
              type="button"
              onClick={() => setArchiveOpen((open) => !open)}
              aria-expanded={archiveOpen}
              aria-controls="previous-days"
              className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 text-xs font-medium uppercase tracking-[0.16em] text-[#5A5347] transition-colors hover:text-[#161513] dark:text-[#B8AE99] dark:hover:text-[#E8DFC8]"
            >
              Previous days
              <span className="text-[#6D6456] dark:text-[#8F8674]">({previous.length})</span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform ${archiveOpen ? 'rotate-180' : ''}`}
              />
            </button>

            <div id="previous-days" hidden={!archiveOpen} className="mt-2 divide-y divide-[#DED5C3] dark:divide-[#1B1F28]">
              {previous.map((note) => (
                <details key={note.id} className="group py-3">
                  <summary className="flex cursor-pointer list-none items-baseline gap-x-3 gap-y-1 text-sm marker:content-none">
                    <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#6D6456] dark:text-[#8F8674]">
                      {dayLabel(note.date)}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-[#3B362F] dark:text-[#C8BEA8]">
                      {note.location ? `${note.location} — ` : ''}
                      {note.body.replace(/\s+/g, ' ')}
                    </span>
                    <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#8A8172] transition-transform group-open:rotate-180 dark:text-[#8F8674]" />
                  </summary>
                  <div className="mt-3 max-w-[62ch]">
                    <Paragraphs body={note.body} />
                  </div>
                </details>
              ))}
            </div>
          </div>
        )}
      </div>

      {zoomedPhoto && (
        <PhotoLightbox
          src={zoomedPhoto}
          alt={photoAlt(Math.max(0, photoList.indexOf(zoomedPhoto)))}
          caption={latest.location}
          onClose={() => setZoomedPhoto(null)}
        />
      )}
    </section>
  );
};
