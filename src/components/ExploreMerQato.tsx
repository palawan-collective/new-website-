import { Fragment, useState, type CSSProperties } from 'react';
import { ArrowRight, ChevronDown } from 'lucide-react';

const topics = [
  {
    id: 'background',
    title: 'Work in the background',
    image: 'window-latch.webp',
    alt: 'An ink illustration of a hand opening a window latch tied with crimson cord.',
    description: 'Routine work runs quietly. See what’s done and what needs your attention.',
    href: '#icm',
    link: 'See how it works',
  },
  {
    id: 'method',
    title: 'How ICM works',
    image: 'icm-icm.webp',
    alt: 'A crimson trace connects a source slip to the matching row on a report.',
    description: 'ICM files tell an automation what to do, which records to use, and when to ask you.',
    href: '#icm',
    link: 'Explore the three steps',
  },
  {
    id: 'data',
    title: 'Your data, in your hands',
    image: 'sovereign-fingerprint.webp',
    alt: 'A hand lifts a translucent sheet marked with a crimson fingerprint.',
    description: 'Keep control of your records and see what ran, what it used, and what still needs a decision.',
    href: '#sovereign',
    link: 'Read about data ownership',
  },
  {
    id: 'notes',
    title: 'From the Field Notes',
    image: 'open-window.webp',
    alt: 'A crimson-tabbed folder rests on a wooden sill beside an open window.',
    description: 'Notes on building with open-source tools and making more room for life outside work.',
    href: '#timeline',
    link: 'Browse the Field Notes',
  },
] as const;

export function ExploreMerQato() {
  const [selected, setSelected] = useState<(typeof topics)[number]['id']>('background');

  return (
    <section id="explore" aria-labelledby="explore-heading" className="mt-12 scroll-mt-24 border-t border-[#DED5C3] pt-8 dark:border-[#282520] sm:mt-16 sm:pt-10">
      <h2 id="explore-heading" className="font-display text-4xl font-semibold leading-none tracking-tight sm:text-5xl">
        Explore MerQato
      </h2>
      <div className="mt-6 grid md:grid-cols-[minmax(0,1fr)_minmax(0,1.9fr)] md:grid-rows-[repeat(4,max-content)_1fr] md:gap-x-10 lg:gap-x-14">
        {topics.map((topic, index) => {
          const active = selected === topic.id;
          return (
            <Fragment key={topic.id}>
              <button id={`explore-topic-${topic.id}`} type="button" aria-expanded={active}
                aria-controls={active ? 'explore-detail' : undefined}
                onClick={() => setSelected(topic.id)}
                style={{ '--topic-row': index + 1 } as CSSProperties}
                className="group relative flex min-h-14 w-full cursor-pointer items-center justify-between gap-3 border-b border-[#CBBFA8] py-3 text-left font-display text-2xl font-semibold leading-tight focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D6001C] md:col-start-1 md:row-start-[var(--topic-row)] dark:border-[#39342b]">
                <span>{topic.title}</span>
                <ArrowRight aria-hidden="true" className={`hidden h-4 w-4 shrink-0 md:block ${active ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`} />
                <ChevronDown aria-hidden="true" className={`h-4 w-4 shrink-0 motion-safe:transition-transform md:hidden ${active ? 'rotate-180' : ''}`} />
                {active && <span aria-hidden="true" className="explore-rule absolute inset-x-0 -bottom-px h-0.5 bg-[#D6001C]" />}
              </button>
              {active && (
                <div id="explore-detail" role="region" aria-labelledby={`explore-topic-${topic.id}`}
                  className="explore-detail min-w-0 pb-5 pt-4 md:col-start-2 md:row-span-5 md:row-start-1 md:py-0">
                  <img src={`/assets/field-notes/${topic.image}`} alt={topic.alt}
                    className="block aspect-[16/10] w-full object-cover object-center" decoding="async" loading="lazy" />
                  <p className="mt-3 max-w-[60ch] text-base leading-relaxed sm:mt-4 sm:text-lg">{topic.description}</p>
                  <a href={topic.href} className="mt-2 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-[#B80018] underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 dark:text-[#FF6678]">
                    {topic.link} <ArrowRight aria-hidden="true" className="h-4 w-4" />
                  </a>
                </div>
              )}
            </Fragment>
          );
        })}
      </div>
    </section>
  );
}
