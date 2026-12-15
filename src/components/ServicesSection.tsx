import React from 'react';
import { ArrowRight, BookOpen, CalendarCheck, MessageSquare } from 'lucide-react';

const outcomes = [
  {
    number: '01',
    icon: MessageSquare,
    title: 'Inquiries answered',
    lead: 'Every message gets a real reply, in your voice.',
    body: 'Website forms, email and social messages are answered within the hour, qualified, and logged. Anything that needs your judgement is handed to you with the context already gathered — not a blank inbox.',
  },
  {
    number: '02',
    icon: CalendarCheck,
    title: 'Bookings held',
    lead: 'Availability checked before you promise a room.',
    body: 'Direct bookings are confirmed, deposits collected and the calendar updated in the same motion. No double-bookings, no spreadsheet, no “let me check and get back to you”.',
  },
  {
    number: '03',
    icon: BookOpen,
    title: 'Books recorded',
    lead: 'Every sale written down the day it happens.',
    body: 'Sales, purchases and expenses recorded as they occur, in the format your accountant and the BIR expect. No December pile of receipts, no guessing what was paid.',
  },
];

export const ServicesSection: React.FC<{ onContact: () => void }> = ({ onContact }) => (
  <section
    id="services"
    aria-labelledby="services-heading"
    className="scroll-mt-[128px] border-b border-[#DED5C3] dark:border-[#1B1F28]"
  >
    <div className="mx-auto max-w-[1200px] px-5 py-16 sm:px-8 sm:py-20">
      <div className="grid gap-6 border-b border-[#161513]/70 pb-8 dark:border-[#E8DFC8]/40 md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] md:items-end">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#8A6820] dark:text-[#C4A35A] sm:text-[11px]">
            What we do
          </p>
          <h2
            id="services-heading"
            className="mt-4 max-w-[24ch] font-display text-4xl font-semibold leading-[1.05] text-[#161513] dark:text-[#E8DFC8] sm:text-5xl lg:text-6xl"
          >
            One thread, from the first message to the filed book.
          </h2>
        </div>
        <p className="max-w-[46ch] text-base leading-relaxed text-[#3B362F] dark:text-[#C8BEA8] sm:text-[17px]">
          We do not hand you software and a login. We set the system up, we run it with you,
          and the work lands done. You approve what leaves the building.
        </p>
      </div>

      <ol className="mt-10 grid gap-8 sm:gap-10 lg:grid-cols-3 lg:gap-8">
        {outcomes.map((outcome) => {
          const Icon = outcome.icon;
          return (
            <li key={outcome.number} className="border-t-2 border-[#D6001C] pt-5 dark:border-[#E60023]">
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.22em] text-[#8A6820] dark:text-[#C4A35A]">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {outcome.number}
                </span>
              </div>
              <h3 className="mt-4 font-display text-2xl font-semibold leading-tight text-[#161513] dark:text-[#E8DFC8]">
                {outcome.title}
              </h3>
              <p className="mt-2 max-w-[40ch] text-[15px] font-medium leading-snug text-[#D6001C] dark:text-[#FF5369]">
                {outcome.lead}
              </p>
              <p className="mt-3 max-w-[44ch] text-[15px] leading-relaxed text-[#3B362F] dark:text-[#C8BEA8]">
                {outcome.body}
              </p>
            </li>
          );
        })}
      </ol>

      <div className="mt-12 flex flex-col gap-5 border-t border-[#DED5C3] pt-8 dark:border-[#1B1F28] sm:flex-row sm:items-center sm:justify-between">
        <p className="max-w-[56ch] text-[15px] leading-relaxed text-[#3B362F] dark:text-[#C8BEA8]">
          All three run on one system, installed for you, on infrastructure you control.
        </p>
        <button type="button" onClick={onContact} className="field-cta shrink-0 cursor-pointer">
          <span>Talk about your business</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  </section>
);
