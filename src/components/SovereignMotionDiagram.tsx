import React, { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowRight } from 'lucide-react';

interface StageSpec {
  id: 'context' | 'icm' | 'automations';
  code: string;
  label: string;
  nodeTitle: string;
  artworkLabel: string;
  detail: string;
}

const STAGES: StageSpec[] = [
  {
    id: 'context',
    code: '01',
    label: 'Context',
    nodeTitle: 'Structured Business Context',
    artworkLabel: 'Source context',
    detail: 'Ledgers, guest records, and SOPs indexed locally with strict role boundaries.',
  },
  {
    id: 'icm',
    code: '02',
    label: 'ICM Engine',
    nodeTitle: 'Interpretable Context Methodology',
    artworkLabel: 'Assembled context',
    detail: 'Deterministic context assembly, transparent prompt traces, and zero hidden black boxes.',
  },
  {
    id: 'automations',
    code: '03',
    label: 'Automations',
    nodeTitle: 'Business Workflow Execution',
    artworkLabel: 'Workflow action',
    detail: 'Autonomous reporting, dispatch, and self-hosted routines running on private models.',
  },
];

export const SovereignMotionDiagram: React.FC = () => {
  const prefersReducedMotion = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState(1);
  const activeStage = STAGES[activeIndex];

  return (
    <section id="icm" aria-labelledby="icm-heading" className="scroll-mt-24">
      <h2 id="icm-heading" className="font-display text-4xl sm:text-5xl font-semibold tracking-tight">
        How ICM works
      </h2>
      <div role="group" aria-label="Explore the ICM stages" className="mt-4 grid grid-cols-3 border-b border-[#D4CBB8] dark:border-[#41403C]">
        {STAGES.map((stage, index) => (
          <button
            key={stage.id}
            type="button"
            aria-pressed={activeIndex === index}
            aria-controls="icm-stage-detail"
            onClick={() => setActiveIndex(index)}
            className="relative px-1 py-3 text-center text-xs font-mono sm:text-sm cursor-pointer aria-pressed:font-semibold focus-visible:outline-2 focus-visible:outline-[#D6001C]"
          >
            {stage.code} {stage.label}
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
      <motion.img
        src="/assets/field-notes/icm-workflow.webp"
        alt="Field notes become aligned source sheets, then a workflow checklist."
        width={1360}
        height={386}
        loading="lazy"
        initial={prefersReducedMotion ? false : { opacity: 0.65, y: 8 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.35 }}
        transition={{ duration: prefersReducedMotion ? 0 : 0.55, ease: 'easeOut' }}
        className="mt-4 block h-auto w-full bg-[#F5F0E6]"
      />
      <div aria-hidden="true" className="grid grid-cols-3 mt-3 text-center font-display text-sm sm:text-xl">
        {STAGES.map((stage, index) => (
          <div key={stage.id} className="relative">
            <motion.span
              className="inline-block"
              initial={false}
              animate={{ y: prefersReducedMotion || index !== activeIndex ? 0 : -3 }}
            >
              {stage.artworkLabel}
            </motion.span>
            {index < STAGES.length - 1 && <ArrowRight className="absolute top-1/2 right-0 w-3 h-3 -translate-y-1/2 translate-x-1/2 text-[#D6001C] sm:h-4 sm:w-4" />}
          </div>
        ))}
      </div>
      <div id="icm-stage-detail" aria-live="polite" className="mt-4 min-h-24 border-t border-[#D4CBB8] dark:border-[#41403C] pt-4 text-center">
        <AnimatePresence initial={false} mode="wait">
          <motion.div
            key={activeStage.id}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, y: -5 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.18 }}
          >
            <h3 className="font-display text-xl sm:text-2xl font-semibold text-[#D6001C] dark:text-[#FF5468]">
              {activeStage.nodeTitle}
            </h3>
            <p className="mt-1 text-sm leading-relaxed">{activeStage.detail}</p>
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
};
