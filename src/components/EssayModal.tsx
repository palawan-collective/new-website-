import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Copy, Moon, Sun, X } from 'lucide-react';
import { storyToMarkdown } from '../data/defaultSite';
import { StoryEntry } from '../types/site';
import { EditorialIllustration } from './EditorialIllustrations';

interface EssayModalProps {
  story: StoryEntry | null;
  defaultPaperMode?: boolean;
  onClose: () => void;
  onPrev: (() => void) | null;
  onNext: (() => void) | null;
}

export const EssayModal: React.FC<EssayModalProps> = ({
  story,
  defaultPaperMode = false,
  onClose,
  onPrev,
  onNext,
}) => {
  const [paperMode, setPaperMode] = useState(defaultPaperMode);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setPaperMode(defaultPaperMode);
  }, [defaultPaperMode, story?.id]);

  useEffect(() => {
    if (!story) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft' && onPrev) onPrev();
      if (e.key === 'ArrowRight' && onNext) onNext();
    };
    window.addEventListener('keydown', handleKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handleKey);
      document.body.style.overflow = '';
    };
  }, [story, onClose, onPrev, onNext]);

  if (!story) return null;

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
        <span className="bg-[#C41414] text-[#F5EFE2] px-2 py-0.5 inline-block leading-tight">
          {match}
        </span>
        {after}
      </>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-xs p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="essay-modal-title"
      onClick={onClose}
    >
      <div
        className={`relative w-full max-w-3xl my-auto rounded-xl border transition-colors duration-200 max-h-[92vh] overflow-y-auto ${
          paperMode
            ? 'bg-[#F2ECE0] text-[#161513] border-[#CFC6B4]'
            : 'bg-[#0D1117] text-[#E8DFC8] border-[#262B36]'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Modal Controls */}
        <div
          className={`sticky top-0 z-10 flex items-center justify-between gap-4 px-6 py-4 border-b backdrop-blur-md ${
            paperMode
              ? 'bg-[#F2ECE0]/95 border-[#D8D0C0]'
              : 'bg-[#0D1117]/95 border-[#222732]'
          }`}
        >
          <div
            className={`text-xs tracking-wide font-mono tabular-nums truncate ${
              paperMode ? 'text-[#5A5347]' : 'text-[#A89E8A]'
            }`}
          >
            {story.issueNumber} — ESSAY · {story.dateLabel} · {story.readTime}
          </div>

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
              {copied ? <Check className="w-3.5 h-3.5 text-[#C41414]" /> : <Copy className="w-3.5 h-3.5" />}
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

            <button
              type="button"
              onClick={onClose}
              className={`inline-flex items-center justify-center w-9 h-9 rounded-md border transition-colors cursor-pointer ${
                paperMode
                  ? 'border-[#C8BFB0] text-[#161513] hover:bg-[#E7DFCF]'
                  : 'border-[#2D3340] text-[#E8DFC8] hover:bg-[#161C26]'
              }`}
              aria-label="Close essay"
            >
              <X className="w-4 h-4" />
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
            {story.location} · {story.era} · {story.tags.join(' / ')}
          </div>

          <h2
            id="essay-modal-title"
            className="font-display text-3xl sm:text-4xl lg:text-[2.65rem] font-semibold leading-[1.12] tracking-tight mb-6 [text-wrap:balance]"
          >
            {renderHighlightedTitle()}
          </h2>

          <div className="mb-8">
            <EditorialIllustration
              kind={story.illustration}
              paperMode={paperMode}
              className="w-full h-44 sm:h-52"
            />
            <p
              className={`mt-2 text-xs italic font-display ${
                paperMode ? 'text-[#655D50]' : 'text-[#9B917E]'
              }`}
            >
              Fig. {story.issueNumber.replace('N° ', '')} — Field diagram from {story.location}.
            </p>
          </div>

          <div className="space-y-5 max-w-[66ch] text-[16px] leading-[1.75]">
            {story.paragraphs.map((para, index) => (
              <p
                key={index}
                className={
                  index === 0
                    ? `essay-dropcap ${paperMode ? 'text-[#1F1D19]' : 'text-[#E8DFC8]'}`
                    : paperMode
                    ? 'text-[#2C2924]'
                    : 'text-[#D6CCB4]'
                }
              >
                {para}
              </p>
            ))}
          </div>

          {/* Pull Quote with clean top/bottom hairline rules */}
          <blockquote
            className={`my-9 py-6 border-y font-display italic text-xl sm:text-2xl leading-snug ${
              paperMode
                ? 'border-[#CFC6B4] text-[#161513]'
                : 'border-[#282D38] text-[#C4A35A]'
            }`}
          >
            “{story.pullQuote}”
          </blockquote>

          {/* Structured Field Notes */}
          <div className="mt-8">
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
                      paperMode ? 'text-[#C41414]' : 'text-[#C4A35A]'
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
          </div>
        </article>

        {/* Prev / Next Footer */}
        <div
          className={`flex items-center justify-between gap-4 px-6 sm:px-12 py-4 border-t ${
            paperMode
              ? 'border-[#D8D0C0] bg-[#EAE2D2]'
              : 'border-[#222732] bg-[#0A0D12]'
          }`}
        >
          <button
            type="button"
            disabled={!onPrev}
            onClick={onPrev ?? undefined}
            className={`inline-flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              onPrev
                ? paperMode
                  ? 'text-[#161513] hover:bg-[#DDD3C0] cursor-pointer'
                  : 'text-[#E8DFC8] hover:bg-[#161C26] cursor-pointer'
                : 'opacity-35 cursor-not-allowed'
            }`}
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Newer Story</span>
          </button>

          <button
            type="button"
            disabled={!onNext}
            onClick={onNext ?? undefined}
            className={`inline-flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              onNext
                ? paperMode
                  ? 'text-[#161513] hover:bg-[#DDD3C0] cursor-pointer'
                  : 'text-[#E8DFC8] hover:bg-[#161C26] cursor-pointer'
                : 'opacity-35 cursor-not-allowed'
            }`}
          >
            <span>Older Story</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
