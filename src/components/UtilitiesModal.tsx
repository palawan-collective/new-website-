import React, { useEffect, useState } from 'react';
import { Check, Copy, Download, Mail, X } from 'lucide-react';
import { generateRssXml } from '../data/defaultSite';
import { StoryEntry } from '../types/site';

interface RssModalProps {
  open: boolean;
  stories: StoryEntry[];
  onClose: () => void;
}

export const RssModal: React.FC<RssModalProps> = ({ open, stories, onClose }) => {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  const xml = generateRssXml(stories);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(xml);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleDownload = () => {
    const blob = new Blob([xml], { type: 'application/rss+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'rss.xml';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rss-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-xl border border-[#D4CBB8] dark:border-[#262B36] bg-[#F5F0E6] dark:bg-[#0D1117] text-[#161513] dark:text-[#E8DFC8] p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#DED5C3] dark:border-[#222732]">
          <div>
            <h3 id="rss-modal-title" className="font-display text-2xl font-semibold">
              Open RSS 2.0 Feed
            </h3>
            <p className="text-xs text-[#5A5347] dark:text-[#A89E8A] mt-0.5">
              Static, self-hosted syndication XML generated client-side without external APIs.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 inline-flex items-center justify-center rounded-md border border-[#CBBFA8] dark:border-[#2D3340] hover:bg-[#EAE2D2] dark:hover:bg-[#161C26] cursor-pointer"
            aria-label="Close RSS dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <pre className="mt-4 max-h-72 overflow-auto rounded-lg border border-[#D4CBB8] dark:border-[#222732] bg-[#ECE4D4] dark:bg-[#080808] p-4 text-xs font-mono text-[#2C2924] dark:text-[#CFC6B2] leading-relaxed">
          {xml}
        </pre>

        <div className="mt-5 flex flex-wrap items-center justify-end gap-3">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-md border border-[#CBBFA8] dark:border-[#2D3340] hover:bg-[#EAE2D2] dark:hover:bg-[#161C26] transition-colors cursor-pointer"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-[#8A6820] dark:text-[#C4A35A]" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            <span>{copied ? 'Copied XML' : 'Copy XML'}</span>
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-md bg-[#161513] text-[#F5F0E6] dark:bg-[#C4A35A] dark:text-[#080808] hover:opacity-90 transition-opacity cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download rss.xml</span>
          </button>
        </div>
      </div>
    </div>
  );
};

interface ContactModalProps {
  open: boolean;
  email: string;
  onClose: () => void;
}

export const ContactModal: React.FC<ContactModalProps> = ({ open, email, onClose }) => {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="contact-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-xl border border-[#D4CBB8] dark:border-[#262B36] bg-[#F5F0E6] dark:bg-[#0D1117] text-[#161513] dark:text-[#E8DFC8] p-6 sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#DED5C3] dark:border-[#222732]">
          <div>
            <h3 id="contact-modal-title" className="font-display text-2xl font-semibold">
              Direct Field Dispatch
            </h3>
            <p className="text-xs text-[#5A5347] dark:text-[#A89E8A] mt-1">
              Palawan Island &amp; Vietnam · Off-grid resorts, permitting, or sovereign data systems.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 inline-flex items-center justify-center rounded-md border border-[#CBBFA8] dark:border-[#2D3340] hover:bg-[#EAE2D2] dark:hover:bg-[#161C26] cursor-pointer"
            aria-label="Close contact dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-5 space-y-4 text-sm text-[#2C2924] dark:text-[#CFC6B2] leading-relaxed">
          <p>
            Reach out directly for conversations around Palawan solar builds, ECC/LGU/SEC/BIR execution,
            merQato.digital hospitality operations, or open-source self-hosted data &amp; model tooling.
          </p>

          <div className="flex items-center justify-between gap-3 rounded-lg border border-[#D4CBB8] dark:border-[#262B36] bg-[#ECE4D4] dark:bg-[#080808] px-4 py-3">
            <span className="font-mono text-sm text-[#161513] dark:text-[#E8DFC8] truncate">
              {email}
            </span>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-[#CBBFA8] dark:border-[#2D3340] hover:bg-[#DFD5C2] dark:hover:bg-[#161C26] cursor-pointer shrink-0"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-[#8A6820] dark:text-[#C4A35A]" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium rounded-md border border-[#CBBFA8] dark:border-[#2D3340] hover:bg-[#EAE2D2] dark:hover:bg-[#161C26] cursor-pointer"
          >
            Close
          </button>
          <a
            href={`mailto:${email}?subject=Field%20Inquiry%20%E2%80%94%20Palawan%20%2F%20merQato.digital`}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-md bg-[#161513] text-[#F5F0E6] dark:bg-[#C4A35A] dark:text-[#080808] hover:opacity-90 transition-opacity"
          >
            <Mail className="w-3.5 h-3.5" />
            <span>Open Email Client</span>
          </a>
        </div>
      </div>
    </div>
  );
};
