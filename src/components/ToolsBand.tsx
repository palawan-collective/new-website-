import { ArrowUpRight } from 'lucide-react';

/**
 * Compact homepage band that replaced the old three-column Tools grid.
 * Full lists live on /tools/ (free, registry-driven) and /solutions/ (quote).
 */
export function ToolsBand() {
  return (
    <section aria-labelledby="tools-band-heading" className="mt-10 border-y border-[#CBBFA8] bg-[#FBF7EF] dark:border-[#39342b] dark:bg-[#0F0E0C] sm:mt-12">
      <div className="grid items-center gap-8 px-5 py-9 sm:px-8 sm:py-11 lg:grid-cols-[1.08fr_0.92fr] lg:gap-14">
        <div className="min-w-0">
          <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#8A6820] dark:text-[#C4A35A] sm:text-[11px]">
            Tools &amp; solutions
          </p>
          <h2 id="tools-band-heading" className="mt-3 max-w-[19ch] font-display text-3xl font-semibold leading-[1.03] tracking-tight sm:text-4xl lg:text-[2.75rem]">
            Free tools for the day job. <span className="italic text-[#D6001C] dark:text-[#FF5369]">Systems for the business.</span>
          </h2>
          <p className="mt-3 max-w-[56ch] text-[15px] leading-relaxed text-[#3B362F] dark:text-[#C8BEA8] sm:text-base">
            Open Bangka Studio’s editors and 96 browser utilities free — or hand your agent the signed tool registry. When a free tool isn’t enough, we build and run accounting, hospitality and NFC/QR systems by quote.
          </p>
        </div>
        <div className="grid min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
          <a
            href="/tools/"
            className="group flex min-w-0 flex-col rounded-md border border-[#CBBFA8] bg-[#F5F0E6] p-4 transition-colors hover:border-[#161513] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D6001C] dark:border-[#39342b] dark:bg-[#14120F] dark:hover:border-[#E8DFC8]"
          >
            <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#8A6820] dark:text-[#C4A35A]">Free · No account</span>
            <span className="mt-2 font-display text-2xl font-semibold leading-none">Explore free tools</span>
            <span className="mt-2 text-sm leading-relaxed text-[#51483c] dark:text-[#B8AE99]">Bangka Studio editors, Free Tools and the agent desk.</span>
            <span className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-[#D6001C] dark:text-[#FF5369]">
              Open /tools/
              <ArrowUpRight aria-hidden="true" className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </span>
          </a>
          <a
            href="/solutions/"
            className="group flex min-w-0 flex-col rounded-md border border-[#CBBFA8] bg-[#F5F0E6] p-4 transition-colors hover:border-[#161513] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D6001C] dark:border-[#39342b] dark:bg-[#14120F] dark:hover:border-[#E8DFC8]"
          >
            <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#8A6820] dark:text-[#C4A35A]">By quote · Early access</span>
            <span className="mt-2 font-display text-2xl font-semibold leading-none">See business solutions</span>
            <span className="mt-2 text-sm leading-relaxed text-[#51483c] dark:text-[#B8AE99]">Accounting, hospitality and NFC/QR systems we build and run.</span>
            <span className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-[#D6001C] dark:text-[#FF5369]">
              Open /solutions/
              <ArrowUpRight aria-hidden="true" className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </span>
          </a>
        </div>
      </div>
    </section>
  );
}
