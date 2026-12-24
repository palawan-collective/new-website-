import { useState } from 'react';
import { ArrowRight, CheckCircle2, Copy, Settings } from 'lucide-react';
import { workflowInquiry, siteResources } from '../data/workflowInquiry';
import type { SiteConfig } from '../types/site';
import { BrandMark } from './BrandMark';
import { SocialPlatformIcon } from './SocialIcons';
import { POSTHOG_NOTICE, ZERO_TELEMETRY_NOTICE } from '../data/defaultSite';
import { WorkflowInquiryModal } from './WorkflowInquiryModal';

interface SentInquiry {
  name: string;
  email: string;
  whatsapp: boolean;
}

export function SiteFooter({ config, onAdmin }: { config: SiteConfig; onAdmin: () => void }) {
  const { footer, header } = config;
  const email = header.contactEmail;
  const [copyStatus, setCopyStatus] = useState('');
  const [inquiryOpen, setInquiryOpen] = useState(false);
  const [sentInquiry, setSentInquiry] = useState<SentInquiry | null>(null);
  const textLink = 'underline decoration-current/35 underline-offset-4 hover:decoration-current focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D6001C]';
  const privacyNotice = import.meta.env.VITE_POSTHOG_KEY
      ? POSTHOG_NOTICE
      : ZERO_TELEMETRY_NOTICE;

  async function copyContext() {
    setCopyStatus('Copying context…');
    try {
      const response = await fetch('/index.md');
      if (!response.ok || response.headers.get('content-type')?.includes('text/html')) throw new Error('Markdown unavailable');
      await navigator.clipboard.writeText(await response.text());
      setCopyStatus('Context copied.');
    } catch {
      setCopyStatus('Open the ICM context to copy it.');
    }
  }

  return (
<>
    <footer id="site-footer" data-analytics-section="footer" className="border-t border-[#DED5C3] bg-[#F5F0E6] dark:border-[#282520] dark:bg-[#0C0B0A]">
      <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
        <section aria-labelledby="workflow-heading" className="grid items-center gap-7 py-10 sm:py-14 md:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)] lg:gap-14">
          <div>
            <h2 id="workflow-heading" className="max-w-[18ch] font-display text-4xl font-semibold leading-[1.03] tracking-tight sm:text-5xl lg:text-6xl">{workflowInquiry.title}</h2>
            <p className="mt-4 max-w-[43ch] text-base leading-relaxed sm:text-lg">{workflowInquiry.description}</p>
            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2">
              <button
                type="button"
                className="field-cta"
                data-action="draft-workflow-inquiry"
                aria-haspopup="dialog"
                onClick={() => setInquiryOpen(true)}
              >
                <span>Discuss a workflow</span><ArrowRight aria-hidden="true" className="h-4 w-4" />
              </button>
              <a className={`inline-flex min-h-11 items-center text-sm ${textLink}`} href="#icm">What are ICM files?</a>
            </div>
            {sentInquiry && (
              <p role="status" className="mt-4 flex max-w-[46ch] items-start gap-2 rounded-md border border-[#B9D6C2] bg-[#EEF6F0] px-3.5 py-3 text-sm leading-relaxed text-[#1D4B2C] dark:border-[#2E5A3C] dark:bg-[#122016] dark:text-[#B7E4C4]">
                <CheckCircle2 aria-hidden="true" className="mt-0.5 h-4 w-4 flex-none" />
                <span>
                  Thank you, {sentInquiry.name.split(/\s+/)[0] || sentInquiry.name}. Your request is with us — we’ll reply to {sentInquiry.email}
                  {sentInquiry.whatsapp ? ' or on WhatsApp' : ''} within one business day.
                </span>
              </p>
            )}
          </div>
          <img src="/assets/field-notes/closing-notebook.webp" alt="An ink-drawn notebook opens into a coastline, joined by a crimson thread."
            width={990} height={660} loading="lazy" decoding="async" className="block h-auto w-full" />
        </section>

        <section aria-labelledby="resource-heading" className="border-y border-current/20 py-5">
          <div className="mb-4">
            <h2 id="resource-heading" className="font-display text-2xl font-semibold">ICM files &amp; agent links</h2>
            <p className="mt-1 max-w-[70ch] text-sm leading-relaxed">
              Start with MerQato’s ICM context. It gives your agent our scope, source links, and instructions for a workflow inquiry you can review. Every link here is generated from the live registry or published stories.
            </p>
          </div>
          <div className="grid gap-x-6 gap-y-2 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
            <ul className="grid grid-cols-2 gap-x-3 lg:grid-cols-4">
              {siteResources.map(({ path, label, type }) => (
                <li key={path} className="min-w-0">
                  <a href={path} type={type} className={`flex min-h-11 flex-col justify-center py-1 text-sm ${textLink}`}>
                    <span>{label}</span><span className="font-mono text-xs text-[#785820] dark:text-[#DBB96E]">{path}</span>
                  </a>
                </li>
              ))}
            </ul>
            <button type="button" onClick={copyContext} data-action="copy-markdown-context" className="field-cta w-fit">
              <span>Copy ICM context</span><Copy aria-hidden="true" className="h-4 w-4" />
            </button>
          </div>
          {copyStatus && <p role="status" className="mt-2 text-sm">{copyStatus}</p>}
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-1">
            <span className="font-mono text-xs uppercase tracking-[0.14em] text-[#785820] dark:text-[#DBB96E]">Verify our work</span>
            <a href="#timeline" className={`inline-flex min-h-11 items-center text-sm ${textLink}`}>Field notes</a>
            <a href="#gallery" className={`inline-flex min-h-11 items-center text-sm ${textLink}`}>Work photos</a>
            <a href="/tools.json" className={`inline-flex min-h-11 items-center font-mono text-xs ${textLink}`}>/tools.json</a>
            <a href="/.well-known/jwks.json" className={`inline-flex min-h-11 items-center font-mono text-xs ${textLink}`}>/.well-known/jwks.json</a>
            <a href="https://github.com/palawan-collective" target="_blank" rel="noopener noreferrer" className={`inline-flex min-h-11 items-center text-sm ${textLink}`}>Source code ↗</a>
            <span className="text-sm opacity-70">Palawan, Philippines — serving clients locally and remotely</span>
          </div>
        </section>

        <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-4 py-6">
          <div className="min-w-0">
            <a href="#top" className="inline-flex items-center gap-2 font-semibold focus-visible:outline-2">
              <BrandMark className="h-4 w-7" />
              <span>{header.brandMain}<span className="text-[#D6001C] dark:text-[#FF5369]">{header.brandAccent}</span></span>
            </a>
            <a href={`mailto:${email}`} className={`mt-1 block break-all text-sm ${textLink}`}>{email}</a>
            <div className="-ml-2 mt-1 flex flex-wrap">
              {footer.socials.filter(social => social.enabled && social.url.trim()).map(social => (
                <a key={social.id} className="field-social" href={social.url} aria-label={social.label} target="_blank" rel="noopener noreferrer">
                  <SocialPlatformIcon platform={social.platform} className="h-4 w-4" />
                </a>
              ))}
            </div>
          </div>
          <nav aria-label="Footer" className="flex min-w-0 flex-wrap gap-x-4 gap-y-2 text-sm">
            {header.navLinks.map(link => <a key={link.id} href={link.href} className={textLink}>{link.label}</a>)}
            {footer.ourSites.map(site => <a key={site.id} href={site.url} className={textLink} rel="noopener noreferrer" target="_blank">{site.label} ↗</a>)}
          </nav>
        </div>
        <details className="border-t border-current/20 py-3 text-sm">
          <summary className="w-fit cursor-pointer">Field Notes disclaimer · Privacy &amp; open standards</summary>
          <div className="mt-3 max-w-[72ch] space-y-2 leading-relaxed">
            <p>{footer.regulatoryDisclaimer}</p><p>{privacyNotice}</p>
          </div>
        </details>
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 border-t border-current/20 py-3 text-xs">
          <p>{footer.copyrightText}</p>
          <p>Palawan Island · London · Texas</p>
          <button type="button" onClick={onAdmin} className={`inline-flex min-h-11 items-center gap-1 ${textLink}`}><Settings aria-hidden="true" className="h-3 w-3" /> Admin</button>
        </div>
      </div>
    </footer>
    <WorkflowInquiryModal
      open={inquiryOpen}
      email={email}
      onClose={() => setInquiryOpen(false)}
      onSuccess={(result) => {
        setInquiryOpen(false);
        setSentInquiry(result);
      }}
    />
    </>
  );
}
