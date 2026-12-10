import { ArrowUpRight, BookOpen, FileSpreadsheet, ReceiptText } from 'lucide-react';

const studio = 'https://studio.palawancollective.com';
const toolbox = 'https://tools.merqato.digital';
const susi = 'https://susi.merqato.digital';

const editors = [
  { slug: 'binturong', name: 'Binturong · PhotoCraft', description: 'Layers, masking, retouching and graphics.' },
  { slug: 'tandikan', name: 'Tandikan · VectorCraft', description: 'Illustration, logos and scalable design.' },
  { slug: 'pawikan', name: 'Pawikan · PDFCraft', description: 'Edit, organize and export PDF files.' },
];

const susiFeatures = [
  { icon: ReceiptText, name: 'Sequential invoices', description: 'Numbered in order, issued from the same screen.' },
  { icon: BookOpen, name: 'Sales & Purchase Books', description: 'Sales, purchases and expenses kept in one place.' },
  { icon: FileSpreadsheet, name: '2550Q, one click', description: 'Quarterly VAT figures generated from your entries.' },
];

export function ToolsSection() {
  return (
    <section id="tools" aria-labelledby="tools-heading" className="mt-12 scroll-mt-28 border-y border-[#CBBFA8] py-8 sm:mt-16 sm:py-10 dark:border-[#39342b]">
      <h2 id="tools-heading" className="font-display text-4xl font-semibold leading-tight sm:text-5xl">Tools for everyday work</h2>
      <div className="mt-6 grid gap-8 md:grid-cols-2 lg:grid-cols-3 lg:gap-10">
        <div className="flex min-w-0 flex-col">
          <h3 className="font-display text-3xl font-semibold sm:text-4xl">Bangka Studio</h3>
          <p className="mt-1 text-base">Photo, vector and PDF editing.</p>
          <ul className="my-5 space-y-2">
            {editors.map(editor => (
              <li key={editor.slug}>
                <a href={`${studio}/editors/${editor.slug}/`}
                  className="group flex min-h-16 items-center gap-3 rounded-sm py-1 text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D6001C] sm:gap-4">
                  <img src={`/assets/tools/${editor.slug}.webp`} alt="" width={192} height={192} loading="lazy" className="h-14 w-14 shrink-0 rounded-lg object-cover sm:h-16 sm:w-16" />
                  <span className="min-w-0">
                    <span className="block font-semibold group-hover:underline group-focus-visible:underline">{editor.name}</span>
                    <span className="block text-sm text-[#51483c] dark:text-[#C8BEA8]">{editor.description}</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
          <a className="field-cta mt-auto w-fit" href={`${studio}/`}>
            <span>Get free access</span><ArrowUpRight aria-hidden="true" className="h-4 w-4" />
          </a>
        </div>

        <div className="flex min-w-0 flex-col border-t border-[#CBBFA8] pt-6 md:border-l md:border-t-0 md:pl-8 md:pt-0 lg:pl-10 dark:border-[#39342b]">
          <div className="flex items-baseline gap-3">
            <h3 className="font-display text-3xl font-semibold sm:text-4xl">SUSI Books</h3>
            <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#047857] dark:text-[#34D399]">Free</span>
          </div>
          <p className="mt-1 text-base">BIR-compliant accounting for Philippine businesses.</p>
          <ul className="my-5 space-y-2">
            {susiFeatures.map(feature => (
              <li key={feature.name} className="flex min-h-16 items-center gap-3 py-1 sm:gap-4">
                <span aria-hidden="true" className="grid h-14 w-14 shrink-0 place-items-center rounded-lg bg-[#059669]/10 text-[#047857] sm:h-16 sm:w-16 dark:bg-[#059669]/20 dark:text-[#34D399]">
                  <feature.icon className="h-6 w-6" strokeWidth={1.5} />
                </span>
                <span className="min-w-0">
                  <span className="block font-semibold">{feature.name}</span>
                  <span className="block text-sm text-[#51483c] dark:text-[#C8BEA8]">{feature.description}</span>
                </span>
              </li>
            ))}
          </ul>
          <a className="field-cta mt-auto w-fit" href={`${susi}/`}>
            <span>Open SUSI Books</span><ArrowUpRight aria-hidden="true" className="h-4 w-4" />
          </a>
        </div>

        <div className="flex min-w-0 flex-col border-t border-[#CBBFA8] pt-6 md:col-span-2 lg:col-span-1 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0 dark:border-[#39342b]">
          <h3 className="font-display text-3xl font-semibold sm:text-4xl">Free Tools</h3>
          <p className="mt-1 max-w-sm text-base">96 tools for PDFs, documents, images and audio. Your files stay in your browser.</p>
          <img src="/assets/tools/free-tools.webp" alt="" width={399} height={249} loading="lazy" className="my-4 block h-auto w-full max-w-[20rem]" />
          <a className="field-cta mt-auto w-fit" href={`${toolbox}/`}>
            <span>Browse free tools</span><ArrowUpRight aria-hidden="true" className="h-4 w-4" />
          </a>
        </div>
      </div>
    </section>
  );
}
