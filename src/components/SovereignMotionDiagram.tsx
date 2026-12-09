import React, { useEffect, useRef, useState } from 'react';
import { motion, useInView, useReducedMotion } from 'motion/react';
import { Pause, Play } from 'lucide-react';

const STAGES = [
  {
    id: 'context',
    label: 'Context',
    title: 'Gather the source material',
    detail: 'For a resort stock report, start with the inventory ledger, recent delivery slips and the stockroom procedure.',
    alt: 'A worn inventory ledger and delivery slips on a desk, with a crimson pencil marking a line.',
  },
  {
    id: 'icm',
    label: 'ICM Engine',
    title: 'Assemble context you can trace',
    detail: 'ICM selects the relevant entries, applies the stockroom rules and keeps references to the original records.',
    alt: 'A crimson proofreader’s line links source records to the matching row in a draft report.',
  },
  {
    id: 'automations',
    label: 'Automations',
    title: 'Run the reporting workflow',
    detail: 'The workflow turns that assembled context into a stock report the resort manager can review against the source records.',
    alt: 'A hand pulls crimson thread through the finished report, binding it to its source records.',
  },
];

const STEP_DURATION_MS = 6500;

export const SovereignMotionDiagram: React.FC = () => {
  const prefersReducedMotion = useReducedMotion();
  const artRef = useRef<HTMLDivElement>(null);
  const artInView = useInView(artRef, { amount: 0.4 });
  const [activeIndex, setActiveIndex] = useState(0);
  const [playback, setPlayback] = useState<boolean | null>(null);
  const playing = playback ?? !prefersReducedMotion;
  const activeStage = STAGES[activeIndex];

  useEffect(() => {
    if (!playing || !artInView) return;
    const timer = window.setTimeout(() => {
      setActiveIndex((index) => (index + 1) % STAGES.length);
    }, STEP_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [activeIndex, artInView, playing]);

  return (
    <section id="icm" aria-labelledby="icm-heading" className="scroll-mt-24">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="icm-heading" className="font-display text-4xl sm:text-5xl font-semibold tracking-tight">
          How ICM works
        </h2>
        <button
          type="button"
          aria-label={playing ? 'Pause ICM walkthrough' : 'Play ICM walkthrough'}
          onClick={() => setPlayback(!playing)}
          className="inline-flex min-h-10 items-center gap-2 px-3 text-sm underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-[#D6001C]"
        >
          {playing ? <Pause className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}
          {playing ? 'Pause' : 'Play'}
        </button>
      </div>
      <div role="group" aria-label="Explore the ICM stages" className="mt-4 grid grid-cols-3 border-b border-[#D4CBB8] dark:border-[#41403C]">
        {STAGES.map((stage, index) => (
          <button
            key={stage.id}
            type="button"
            aria-pressed={activeIndex === index}
            aria-controls="icm-stage"
            onClick={() => {
              setActiveIndex(index);
              setPlayback(false);
            }}
            className="relative px-1 py-3 text-center text-xs font-mono sm:text-sm cursor-pointer aria-pressed:font-semibold focus-visible:outline-2 focus-visible:outline-[#D6001C]"
          >
            0{index + 1} {stage.label}
          </button>
        ))}
      </div>
      <motion.div
        aria-hidden="true"
        className="h-0.75 -mt-0.75 w-1/3 bg-[#D6001C]"
        initial={false}
        animate={{ x: `${activeIndex * 100}%` }}
        transition={prefersReducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 360, damping: 30 }}
      />
      <div id="icm-stage">
        <div ref={artRef} className="relative mt-4 aspect-[2/1] overflow-hidden bg-[#F5F0E6]">
          {STAGES.map((stage, index) => (
            <motion.img
              key={stage.id}
              src={`/assets/field-notes/icm-${stage.id}.webp`}
              alt={stage.alt}
              aria-hidden={activeIndex !== index}
              loading="lazy"
              initial={false}
              animate={{
                opacity: index === activeIndex ? 1 : 0,
                scale: prefersReducedMotion || index === activeIndex ? 1 : 1.025,
              }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.45, ease: 'easeOut' }}
              className="absolute inset-0 h-full w-full object-cover"
            />
          ))}
        </div>
        <div aria-live={playing ? 'off' : 'polite'} className="mt-4 min-h-24 border-t border-[#D4CBB8] dark:border-[#41403C] pt-4 text-center">
          <h3 className="font-display text-xl sm:text-2xl font-semibold text-[#D6001C] dark:text-[#FF5468]">
            {activeStage.title}
          </h3>
          <p className="mt-1 text-sm leading-relaxed">{activeStage.detail}</p>
        </div>
      </div>
    </section>
  );
};
