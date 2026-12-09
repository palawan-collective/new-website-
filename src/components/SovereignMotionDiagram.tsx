import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Cpu, Database, Workflow } from 'lucide-react';

interface StageSpec {
  id: 'context' | 'icm' | 'automations';
  code: string;
  label: string;
  nodeTitle: string;
  detail: string;
}

const STAGES: StageSpec[] = [
  {
    id: 'context',
    code: '01',
    label: 'Context',
    nodeTitle: 'Structured Business Context',
    detail: 'Ledgers, guest records, and SOPs indexed locally with strict role boundaries.',
  },
  {
    id: 'icm',
    code: '02',
    label: 'ICM Engine',
    nodeTitle: 'Interpretable Context Methodology',
    detail: 'Deterministic context assembly, transparent prompt traces, and zero hidden black boxes.',
  },
  {
    id: 'automations',
    code: '03',
    label: 'Automations',
    nodeTitle: 'Business Workflow Execution',
    detail: 'Autonomous reporting, dispatch, and self-hosted routines running on private models.',
  },
];

export const SovereignMotionDiagram: React.FC = () => {
  const prefersReducedMotion = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState(1);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (prefersReducedMotion || paused) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % STAGES.length);
    }, 3600);
    return () => window.clearInterval(timer);
  }, [prefersReducedMotion, paused]);

  const activeStage = STAGES[activeIndex];

  return (
    <div
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="rounded-lg border border-[#D4CBB8] dark:border-[#1E2430] bg-[#F5F0E6] dark:bg-[#080B10] overflow-hidden select-none"
    >
      {/* Interactive Stage Switcher Header */}
      <div className="grid grid-cols-3 border-b border-[#D4CBB8] dark:border-[#1A1F2B] bg-[#EFE8DA] dark:bg-[#0B0E14]">
        {STAGES.map((stage, idx) => {
          const active = idx === activeIndex;
          return (
            <button
              key={stage.id}
              type="button"
              onClick={() => setActiveIndex(idx)}
              className={`relative px-2.5 py-2 text-[11px] font-mono transition-colors cursor-pointer whitespace-nowrap truncate ${
                active
                  ? 'text-[#161513] dark:text-[#E8DFC8] font-semibold'
                  : 'text-[#6D6456] dark:text-[#7F7768] hover:text-[#161513] dark:hover:text-[#CFC6B2]'
              }`}
            >
              <span>
                {stage.code} {stage.label}
              </span>
              {active && (
                <motion.div
                  layoutId="icm-stage-bar"
                  transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                  className="absolute inset-x-0 bottom-0 h-[2px] bg-[#D6001C] dark:bg-[#C4A35A]"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Motion Animated Architecture Stage */}
      <div className="relative px-3 sm:px-4 pt-4 pb-3">
        <div className="relative h-[126px] flex items-center justify-between gap-2">
          {/* SVG Signal Flow Layer Behind Nodes */}
          <svg
            viewBox="0 0 360 110"
            fill="none"
            className="pointer-events-none absolute inset-0 w-full h-full"
            aria-hidden="true"
          >
            {/* Base Rails */}
            <path
              d="M 76 55 C 108 55, 114 55, 140 55"
              stroke="currentColor"
              className="text-[#CFC5B2] dark:text-[#232936]"
              strokeWidth="1.4"
            />
            <path
              d="M 220 55 C 246 55, 252 55, 284 55"
              stroke="currentColor"
              className="text-[#CFC5B2] dark:text-[#232936]"
              strokeWidth="1.4"
            />

            {/* Animated Signal Packets Flowing Across Paths */}
            {!prefersReducedMotion && (
              <>
                <motion.path
                  d="M 76 55 L 140 55"
                  stroke="#C4A35A"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeDasharray="10 54"
                  animate={{ strokeDashoffset: [64, 0] }}
                  transition={{ duration: 1.8, repeat: Infinity, ease: 'linear' }}
                />
                <motion.path
                  d="M 220 55 L 284 55"
                  stroke="#D6001C"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeDasharray="10 54"
                  animate={{ strokeDashoffset: [64, 0] }}
                  transition={{ duration: 1.8, repeat: Infinity, ease: 'linear', delay: 0.45 }}
                />
              </>
            )}
          </svg>

          {/* Node 1: Context Store */}
          <motion.button
            type="button"
            onClick={() => setActiveIndex(0)}
            whileHover={prefersReducedMotion ? undefined : { y: -2 }}
            whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
            className={`relative z-10 w-[84px] sm:w-[92px] rounded-md border px-2 py-2.5 flex flex-col items-center gap-1.5 transition-colors cursor-pointer ${
              activeIndex === 0
                ? 'border-[#8A6820] dark:border-[#C4A35A] bg-[#FBF7EE] dark:bg-[#121721]'
                : 'border-[#CFC5B2] dark:border-[#222836] bg-[#ECE4D4] dark:bg-[#0D1117]'
            }`}
          >
            <Database
              className={`w-4 h-4 ${
                activeIndex === 0
                  ? 'text-[#8A6820] dark:text-[#C4A35A]'
                  : 'text-[#5A5347] dark:text-[#9E9482]'
              }`}
              strokeWidth={1.8}
            />
            <span className="text-[10px] font-mono font-medium tracking-tight text-[#161513] dark:text-[#E8DFC8]">
              Context
            </span>
          </motion.button>

          {/* Center Core: Animated Counter-Rotating ICM Engine */}
          <motion.button
            type="button"
            onClick={() => setActiveIndex(1)}
            whileHover={prefersReducedMotion ? undefined : { scale: 1.04 }}
            whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
            aria-label="Inspect ICM Interpretable Context Methodology Engine"
            className="relative z-10 flex flex-col items-center justify-center cursor-pointer focus-visible:outline-none"
          >
            <div className="relative w-[84px] h-[84px] flex items-center justify-center">
              <svg viewBox="0 0 100 100" className="w-full h-full" aria-hidden="true">
                {/* Outer Rotating Segmented Ring */}
                <motion.g
                  style={{ originX: '50px', originY: '50px' }}
                  animate={prefersReducedMotion ? undefined : { rotate: 360 }}
                  transition={{ duration: 22, repeat: Infinity, ease: 'linear' }}
                >
                  <circle
                    cx="50"
                    cy="50"
                    r="44"
                    fill="none"
                    stroke="currentColor"
                    className={
                      activeIndex === 1
                        ? 'text-[#8A6820] dark:text-[#C4A35A]'
                        : 'text-[#B8AE98] dark:text-[#30384A]'
                    }
                    strokeWidth="1.4"
                    strokeDasharray="16 8 4 8"
                  />
                </motion.g>

                {/* Inner Counter-Rotating Precision Ring */}
                <motion.g
                  style={{ originX: '50px', originY: '50px' }}
                  animate={prefersReducedMotion ? undefined : { rotate: -360 }}
                  transition={{ duration: 15, repeat: Infinity, ease: 'linear' }}
                >
                  <circle
                    cx="50"
                    cy="50"
                    r="33"
                    fill="none"
                    stroke="#D6001C"
                    strokeOpacity={activeIndex === 1 ? 0.9 : 0.45}
                    strokeWidth="1.5"
                    strokeDasharray="10 6"
                  />
                </motion.g>

                {/* Core Octagon / Seal */}
                <circle
                  cx="50"
                  cy="50"
                  r="22"
                  className="fill-[#ECE4D4] dark:fill-[#111620] stroke-[#D4CBB8] dark:stroke-[#262E3E]"
                  strokeWidth="1.4"
                />
              </svg>

              <motion.div
                animate={
                  prefersReducedMotion
                    ? undefined
                    : { scale: activeIndex === 1 ? [1, 1.08, 1] : 1 }
                }
                transition={{ duration: 2.2, repeat: activeIndex === 1 ? Infinity : 0 }}
                className="absolute inset-0 flex flex-col items-center justify-center"
              >
                <Cpu className="w-4 h-4 text-[#D6001C] dark:text-[#C4A35A]" strokeWidth={1.9} />
                <span className="mt-0.5 font-mono text-[9.5px] font-bold tracking-wider text-[#161513] dark:text-[#E8DFC8]">
                  ICM
                </span>
              </motion.div>
            </div>
          </motion.button>

          {/* Node 3: Automations */}
          <motion.button
            type="button"
            onClick={() => setActiveIndex(2)}
            whileHover={prefersReducedMotion ? undefined : { y: -2 }}
            whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
            className={`relative z-10 w-[84px] sm:w-[92px] rounded-md border px-2 py-2.5 flex flex-col items-center gap-1.5 transition-colors cursor-pointer ${
              activeIndex === 2
                ? 'border-[#D6001C] bg-[#FBF7EE] dark:bg-[#121721]'
                : 'border-[#CFC5B2] dark:border-[#222836] bg-[#ECE4D4] dark:bg-[#0D1117]'
            }`}
          >
            <Workflow
              className={`w-4 h-4 ${
                activeIndex === 2
                  ? 'text-[#D6001C]'
                  : 'text-[#5A5347] dark:text-[#9E9482]'
              }`}
              strokeWidth={1.8}
            />
            <span className="text-[10px] font-mono font-medium tracking-tight text-[#161513] dark:text-[#E8DFC8]">
              Automate
            </span>
          </motion.button>
        </div>

        {/* Live Animated Stage Readout */}
        <div className="mt-2 pt-2.5 border-t border-[#D4CBB8]/80 dark:border-[#1A1F2B] min-h-[44px]">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeStage.id}
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -4 }}
              transition={{ duration: 0.22 }}
              className="text-center"
            >
              <p className="text-[11px] font-mono font-semibold text-[#8A6820] dark:text-[#C4A35A]">
                {activeStage.nodeTitle}
              </p>
              <p className="mt-0.5 text-[11px] leading-snug text-[#4A443B] dark:text-[#A89E8A]">
                {activeStage.detail}
              </p>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};
