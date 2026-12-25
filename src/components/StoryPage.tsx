import { StoryMarkdown, StoryDeveloperNotes, StoryActionLinks } from './StoryMarkdown';
import { StoryMedia } from './StoryMedia';
import { PhotoLightbox } from './PhotoLightbox';
import { SusiArchitecture } from './SusiArchitecture';
import { KapwaArchitecture } from './KapwaArchitecture';
import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Copy, Moon, Sun } from 'lucide-react';
import { storyToMarkdown } from '../data/defaultSite';
import { StoryEntry } from '../types/site';
import { storyCovers, storyPath } from '../data/storyCovers';
import { EditorialIllustration } from './EditorialIllustrations';

interface StoryPageProps {
  story: StoryEntry;
  defaultPaperMode: boolean;
  newerStory?: StoryEntry;
  olderStory?: StoryEntry;
  onOpenContact: () => void;
}

export const StoryPage: React.FC<StoryPageProps> = ({ story, defaultPaperMode, newerStory, olderStory, onOpenContact }) => {
  const [paperMode, setPaperMode] = useState(defaultPaperMode);
  const [copied, setCopied] = useState(false);
  const [zoomedPhoto, setZoomedPhoto] = useState('');
  const cover = storyCovers[story.id];

  useEffect(() => {
    document.title = `${story.title} | MerQato.digital`;
  }, [story.title]);

  const handleCopyMarkdown = async () => {
    try {
      await navigator.clipboard.writeText(storyToMarkdown(story));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const renderHighlightedTitle = () => {
    if (!story.highlightWord) return story.title;
    const idx = story.title.toLowerCase().indexOf(story.highlightWord.toLowerCase());
    if (idx === -1) return story.title;
    const before = story.title.slice(0, idx);
    const match = story.title.slice(idx, idx + story.highlightWord.length);
    const after = story.title.slice(idx + story.highlightWord.length);

    return (
      <>
        {before}
        <span className="bg-[#D6001C] text-[#F5EFE2] px-2 py-0.5 inline-block leading-tight">
          {match}
        </span>
        {after}
      </>
    );
  };

  return (
    <main className={paperMode ? 'min-h-screen bg-[#F5F0E6] text-[#161513]' : 'min-h-screen bg-[#080808] text-[#E8DFC8]'}>
      <div className="max-w-4xl mx-auto">
        {/* Top Modal Controls */}
        <div
          className={`flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b backdrop-blur-md ${
            paperMode
              ? 'bg-[#F2ECE0]/95 border-[#D8D0C0]'
              : 'bg-[#0D1117]/95 border-[#222732]'
          }`}
        >
          <a href="/#timeline" className="inline-flex items-center gap-2 text-sm underline underline-offset-4">
            <ArrowLeft className="w-4 h-4" /> Back to Field Notes
          </a>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopyMarkdown}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                paperMode
                  ? 'border-[#C8BFB0] text-[#2B2722] hover:bg-[#E7DFCF]'
                  : 'border-[#2D3340] text-[#E8DFC8] hover:bg-[#161C26]'
              }`}
              title="Copy essay as Markdown"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-[#D6001C]" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied MD' : 'Markdown'}</span>
            </button>

            <button
              type="button"
              onClick={() => setPaperMode((p) => !p)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                paperMode
                  ? 'border-[#C8BFB0] text-[#2B2722] hover:bg-[#E7DFCF]'
                  : 'border-[#2D3340] text-[#E8DFC8] hover:bg-[#161C26]'
              }`}
              aria-label={paperMode ? 'Switch to dark reader' : 'Switch to paper reader'}
            >
              {paperMode ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5 text-[#C4A35A]" />}
              <span>{paperMode ? 'Night' : 'Paper'}</span>
            </button>

          </div>
        </div>

        {/* Essay Content */}
        <article className="px-6 sm:px-12 py-8 sm:py-10">
          <div
            className={`text-xs tracking-wider mb-3 font-medium ${
              paperMode ? 'text-[#6A6153]' : 'text-[#C4A35A]'
            }`}
          >
            {story.issueNumber} · {story.dateLabel} · {story.location} · {story.readTime}
          </div>

          <h1
            className="font-display text-3xl sm:text-4xl lg:text-[2.65rem] font-semibold leading-[1.12] tracking-tight mb-6 [text-wrap:balance]"
          >
            {renderHighlightedTitle()}
          </h1>

          <div className="mb-8">
            {story.media ? (
              <StoryMedia media={story.media} className="w-full max-h-[65vh] object-contain bg-[#F5F0E6]" />
            ) : cover ? (
              <img {...cover} className="w-full max-h-[65vh] object-contain bg-[#F5F0E6]" />
            ) : (
              <EditorialIllustration kind={story.illustration} paperMode={paperMode} className="w-full h-52" />
            )}
          </div>

          <p className="mb-6 max-w-[66ch] text-lg leading-relaxed">{story.summary}</p>

          <StoryActionLinks links={story.actionLinks ?? []} paperMode={paperMode} />
          {story.technicalMarkdown?.trim() && <a href="#developer-notes" className="inline-flex mb-6 text-sm underline underline-offset-4 text-[#D6001C]">Jump to technical &amp; developer notes ↓</a>}
          <div className="max-w-[72ch] min-w-0">
            <StoryMarkdown text={story.bodyMarkdown ?? story.paragraphs.join('\n\n')} paperMode={paperMode}/>
          </div>

          {story.gallery?.length ? (
            <section aria-label="Photographs" className="mt-8">
              <p
                className={`mb-3 font-mono text-[10px] uppercase tracking-[0.22em] ${
                  paperMode ? 'text-[#8A6820]' : 'text-[#C4A35A]'
                }`}
              >
                Photographs · {story.gallery.length}
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {story.gallery.map((photo, index) => (
                  <figure key={photo.source.kind === 'url' ? photo.source.url : `photo-${index}`} className="min-w-0">
                    <button
                      type="button"
                      onClick={() => setZoomedPhoto(photo.source.kind === 'url' ? photo.source.url : '')}
                      aria-label={photo.alt ? `Enlarge: ${photo.alt}` : 'Enlarge photograph'}
                      className={`block w-full cursor-zoom-in overflow-hidden rounded-sm border ${
                        paperMode
                          ? 'border-[#D8D0C0] bg-[#F5F0E6]'
                          : 'border-[#232833] bg-[#0B0E13]'
                      }`}
                    >
                      <StoryMedia media={photo} className="h-auto max-h-[420px] w-full object-contain" />
                    </button>
                    {photo.alt && (
                      <figcaption
                        className={`mt-1.5 text-xs leading-snug ${
                          paperMode ? 'text-[#6A6153]' : 'text-[#9E9482]'
                        }`}
                      >
                        {photo.alt}
                      </figcaption>
                    )}
                  </figure>
                ))}
              </div>
            </section>
          ) : null}
          {story.id === 'merqato-digital-island-hospitality' && <SusiArchitecture paperMode={paperMode} />}
          {story.id === 'kapwa-your-own-operating-system' && <KapwaArchitecture paperMode={paperMode} />}
          <StoryDeveloperNotes text={story.technicalMarkdown ?? ''} paperMode={paperMode}/>
          
          {/* Pull Quote with clean top/bottom hairline rules */}
          {story.pullQuote && <blockquote
            className={`my-9 py-6 border-y font-display italic text-xl sm:text-2xl leading-snug ${
              paperMode
                ? 'border-[#CFC6B4] text-[#161513]'
                : 'border-[#282D38] text-[#C4A35A]'
            }`}
          >
            “{story.pullQuote}”
          </blockquote>}

          {/* Structured Field Notes */}
          {story.fieldNotes.length > 0 && <div className="mt-8">
            <h3
              className={`font-display text-xl font-semibold mb-4 ${
                paperMode ? 'text-[#161513]' : 'text-[#E8DFC8]'
              }`}
            >
              Operational Takeaways
            </h3>
            <dl
              className={`divide-y border-y ${
                paperMode
                  ? 'divide-[#D8D0C0] border-[#D8D0C0]'
                  : 'divide-[#232833] border-[#232833]'
              }`}
            >
              {story.fieldNotes.map((note) => (
                <div
                  key={note.label}
                  className="py-3.5 grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-6 items-baseline"
                >
                  <dt
                    className={`text-sm font-medium ${
                      paperMode ? 'text-[#D6001C]' : 'text-[#C4A35A]'
                    }`}
                  >
                    {note.label}
                  </dt>
                  <dd
                    className={`sm:col-span-2 text-sm leading-relaxed ${
                      paperMode ? 'text-[#322E28]' : 'text-[#CFC6B2]'
                    }`}
                  >
                    {note.detail}
                  </dd>
                </div>
              ))}
            </dl>
          </div>}

          {/* Next-step CTA */}
          <section
            aria-labelledby="story-cta-heading"
            className="mt-10 rounded-sm border border-current/20 bg-[#ECE4D4] p-5 sm:p-6 dark:border-[#282520] dark:bg-[#0D1117]"
          >
            <p className={`font-mono text-[10px] uppercase tracking-[0.22em] ${paperMode ? 'text-[#8A6820]' : 'text-[#C4A35A]'}`}>Next step</p>
            <h2 id="story-cta-heading" className={`mt-2 font-display text-2xl font-semibold sm:text-3xl ${paperMode ? 'text-[#161513]' : 'text-[#E8DFC8]'}`}>
              One task you’d hand off every week?
            </h2>
            <p className={`mt-2 max-w-[60ch] text-sm leading-relaxed sm:text-base ${paperMode ? 'text-[#322E28]' : 'text-[#CFC6B2]'}`}>
              Tell us how it works today. We’ll help you figure out what can run in the background and what needs your review.
            </p>
            <button
              type="button"
              onClick={onOpenContact}
              data-action="story-workflow-cta"
              aria-haspopup="dialog"
              className="field-cta mt-4"
            >
              <span>Discuss a workflow</span><ArrowRight aria-hidden="true" className="h-4 w-4" />
            </button>
          </section>
        </article>

        <nav aria-label="Adjacent stories" className="flex flex-wrap justify-between gap-4 border-t border-current/20 px-6 sm:px-12 py-6">
          {newerStory && (
            <a href={storyPath(newerStory.id)} className="inline-flex items-center gap-2 underline">
              <ArrowLeft className="w-4 h-4" /> Newer story
            </a>
          )}
          {olderStory && (
            <a href={storyPath(olderStory.id)} className="ml-auto inline-flex items-center gap-2 underline">
              Older story <ArrowRight className="w-4 h-4" />
            </a>
          )}
        </nav>
      </div>

      {zoomedPhoto && (
        <PhotoLightbox
          src={zoomedPhoto}
          alt={story.gallery?.find(
            (photo) => photo.source.kind === 'url' && photo.source.url === zoomedPhoto,
          )?.alt ?? story.title}
          onClose={() => setZoomedPhoto('')}
        />
      )}
    </main>
  );
};
