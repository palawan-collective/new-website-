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
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/75 p-3 sm:p-5"
      role="dialog" aria-modal="true" aria-labelledby="contact-modal-title" onClick={onClose}>
      <div className="relative w-full max-w-lg rounded-lg border border-[#D4CBB8] bg-[#F5F0E6] p-5 text-[#161513] sm:p-8 dark:border-[#38352e] dark:bg-[#171411] dark:text-[#E8DFC8]"
        onClick={(e) => e.stopPropagation()}>
        <button type="button" onClick={onClose} aria-label="Close contact dialog"
          className="absolute right-2 top-2 grid h-11 w-11 cursor-pointer place-items-center rounded-md hover:bg-black/5 focus-visible:outline-2 dark:hover:bg-white/10">
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
        <h2 id="contact-modal-title" className="pr-9 font-display text-3xl font-semibold leading-tight sm:text-4xl">
          What would you like to spend less time on?
        </h2>
        <p className="mt-4 text-base leading-relaxed">
          Tell us about one task you keep coming back to. We can talk through what should run in the background, what you’d like to review, and when you want to be brought in.
        </p>
        <a href={`mailto:${email}`} className="field-cta mt-5 w-full" data-analytics-section="contact-modal">
          <span>Get in touch</span>
          <Mail className="h-4 w-4" aria-hidden="true" />
        </a>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 text-sm">
          <span className="min-w-0 [overflow-wrap:anywhere]">{email}</span>
          <button type="button" onClick={handleCopy} className="min-h-11 cursor-pointer px-2 underline underline-offset-4">
            {copied ? 'Copied' : 'Copy email'}
          </button>
        </div>
        <img src="/assets/field-notes/ink-envelope.webp" alt="" width={300} height={199}
          className="mx-auto mt-1 block w-32 sm:w-40" />
      </div>
    </div>
  );
};
