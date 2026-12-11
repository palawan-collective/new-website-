export function IcmFilesSection() {
  return (
    <section id="icm" aria-labelledby="icm-heading" className="mt-12 scroll-mt-24 border-t border-[#DED5C3] pt-8 dark:border-[#282520] sm:mt-16 sm:pt-10">
      <div className="max-w-[62ch]">
        <h2 id="icm-heading" className="font-display text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
          What are ICM files?
        </h2>
        <p className="mt-4 text-base leading-relaxed text-[#3B362F] sm:text-lg dark:text-[#C8BEA8]">
          ICM (Interpretable Context Methodology) turns everyday folders and plain text files into step-by-step instructions for our agents. Instead of locking the rules inside complicated code, your work lives in transparent, editable files that both people and agents can easily read and update.
        </p>
      </div>

      <div className="mt-8 grid items-center gap-8 sm:mt-10 md:grid-cols-2 md:gap-12 lg:gap-16">
        <figure className="min-w-0 md:order-2">
          <img
            src="/assets/field-notes/icm-guide.webp"
            alt="ICM guide poster: numbered folders and plain text files flow into agent workflows, under the words Folders and Plain Text Instead of Code."
            width={864}
            height={1152}
            loading="lazy"
            decoding="async"
            className="block h-auto w-full border border-[#DED5C3] bg-[#F5F0E6] dark:border-[#282520]"
          />
        </figure>

        <div className="min-w-0 md:order-1">
          <h3 className="font-display text-2xl font-semibold leading-tight sm:text-3xl">
            How we use them in our business
          </h3>
          <div className="mt-4 space-y-4 text-base leading-relaxed text-[#3B362F] dark:text-[#C8BEA8]">
            <p>
              We set up each job as a set of numbered folders, so the order is always clear — for example,{' '}
              <span className="font-mono text-sm whitespace-nowrap">01-gather-records/</span>,{' '}
              <span className="font-mono text-sm whitespace-nowrap">02-prepare/</span>,{' '}
              <span className="font-mono text-sm whitespace-nowrap">03-review/</span>.
            </p>
            <p>
              Inside each folder, a plain text file tells the agent exactly what to do at that step: which records to use, what rules to follow, and when to stop and ask a person.
            </p>
            <p>
              Because everything is plain files, anyone — technical or not — can open a folder, see what the agent did, change the instructions in plain English, or step in between tasks. No code to touch.
            </p>
            <p>
              For example, a resort stock report starts with the inventory ledger, recent delivery slips, and the stockroom procedure in the first folder. The agent prepares the report step by step from those records. Before anything goes out, a person checks the report against the original records and approves it.
            </p>
            <p>
              That&rsquo;s how we build for our clients: invoices, stock reports, guest follow-ups, and other routine office work — each agent follows your folders and files, and you can check every step.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
