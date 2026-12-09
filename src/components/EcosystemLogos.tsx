import React from 'react';
import { EcosystemLogoPreset } from '../types/site';

export const OpenAILogo: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M22.28 9.82a5.98 5.98 0 0 0-.52-4.91 6.05 6.05 0 0 0-6.51-2.9A6.07 6.07 0 0 0 4.98 4.18a5.98 5.98 0 0 0-4 2.9 6.05 6.05 0 0 0 .74 7.1 5.98 5.98 0 0 0 .51 4.91 6.05 6.05 0 0 0 6.51 2.9A5.98 5.98 0 0 0 13.26 24a6.06 6.06 0 0 0 5.77-4.21 5.99 5.99 0 0 0 4-2.9 6.06 6.06 0 0 0-.75-7.07ZM13.26 22.43a4.48 4.48 0 0 1-2.88-1.04l.14-.08 4.78-2.76a.79.79 0 0 0 .4-.68v-6.74l2.02 1.17a.07.07 0 0 1 .04.05v5.58a4.5 4.5 0 0 1-4.5 4.5ZM3.6 18.3a4.47 4.47 0 0 1-.54-3.01l.14.08 4.78 2.76a.77.77 0 0 0 .78 0l5.84-3.37v2.33a.08.08 0 0 1-.03.06L9.74 19.95a4.5 4.5 0 0 1-6.14-1.65ZM2.34 7.89A4.48 4.48 0 0 1 4.71 5.9V11.6a.77.77 0 0 0 .39.68l5.81 3.35-2.02 1.17a.07.07 0 0 1-.07 0L4 14.03a4.5 4.5 0 0 1-1.66-6.14Zm16.6 3.86-5.84-3.38 2.02-1.16a.08.08 0 0 1 .07 0l4.83 2.79a4.5 4.5 0 0 1-.69 8.12v-5.7a.78.78 0 0 0-.39-.67Zm2.01-3.02-.14-.08-4.78-2.78a.78.78 0 0 0-.78 0L9.41 9.23V6.9a.07.07 0 0 1 .03-.06l4.83-2.79a4.5 4.5 0 0 1 6.68 4.66ZM8.31 12.86l-2.02-1.16a.08.08 0 0 1-.04-.06V6.07a4.5 4.5 0 0 1 7.38-3.45l-.14.08L8.7 5.46a.79.79 0 0 0-.39.68v6.72Zm1.1-2.37 2.6-1.5 2.6 1.5v3l-2.6 1.5-2.6-1.5v-3Z" />
  </svg>
);

export const AnthropicLogo: React.FC<{ className?: string }> = ({ className = 'w-6 h-5' }) => (
  <svg viewBox="0 0 30 22" fill="currentColor" className={className} aria-hidden="true">
    {/* A + slanted \ mark matching Anthropic brand */}
    <path d="M9.6 3h2.9l5.3 16h-3l-1.1-3.4H7.7L6.6 19H3.7L9.6 3Zm-.9 9.9h4l-2-6.2-2 6.2Z" />
    <path d="M18.6 3h3l5.3 16h-3L18.6 3Z" />
  </svg>
);

export const GoogleGLogo: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      fill="#4285F4"
      d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.65Z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.96-1.07 7.95-2.91l-3.87-3c-1.07.72-2.45 1.15-4.08 1.15-3.14 0-5.8-2.12-6.75-4.97H1.25v3.1A12 12 0 0 0 12 24Z"
    />
    <path
      fill="#FBBC05"
      d="M5.25 14.27A7.2 7.2 0 0 1 4.88 12c0-.79.14-1.56.37-2.27V6.63H1.25A12 12 0 0 0 0 12c0 1.94.46 3.77 1.25 5.37l4-3.1Z"
    />
    <path
      fill="#EA4335"
      d="M12 4.76c1.76 0 3.35.61 4.59 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.25 6.63l4 3.1C6.2 6.88 8.86 4.76 12 4.76Z"
    />
  </svg>
);

export const DeepSeekLogo: React.FC<{ className?: string }> = ({ className = 'w-7 h-6' }) => (
  <svg viewBox="0 0 32 24" fill="none" className={className} aria-hidden="true">
    <path
      fill="#3B66F5"
      d="M27.6 5.8c-.9 2.3-2.5 4.1-4.6 5-.6-2.5-2.6-4.3-5.1-4.7-2.9-.4-5.9.9-7.6 3.4-.6-.9-1.6-1.5-2.8-1.6-1.5-.1-2.8.7-3.5 1.9.8.6 1.5 1.3 2 2.2-1.3 2.8-.7 6.1 1.5 8.2 2.7 2.5 7 2.9 10.8 1 4.5-2.2 7.8-7 9.3-15.4Z"
    />
    <circle cx="19.4" cy="12.5" r="1.4" fill="#FFFFFF" />
    <path
      d="M10.4 16.6c1.6 1.2 4 1.5 6 .6"
      stroke="#FFFFFF"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
  </svg>
);

export const GrokLogo: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 26 24" fill="currentColor" className={className} aria-hidden="true">
    {/* Stylized x| mark matching reference card */}
    <path d="M2.5 5h3.2l4.2 5.9L14.4 5h2.9l-5.8 8 6.2 8h-3.2L10 14.9 5.1 21H2.2l6.1-8.4L2.5 5Z" />
    <path d="M19.8 4h2.5v17h-2.5V4Z" />
  </svg>
);

export const HermesAgentLogo: React.FC<{ className?: string }> = ({ className = 'w-14 h-12' }) => (
  <div className="inline-flex items-center justify-center dark:rounded-lg dark:bg-[#F5EFE2] dark:px-1.5 dark:py-0.5">
    <img
      src="/assets/logos/hermes-agent.png"
      alt="Hermes Agent"
      referrerPolicy="no-referrer"
      className={`${className} object-contain`}
    />
  </div>
);

export const CoolifyBadge: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div
    className={`inline-flex items-center gap-2.5 rounded-xl bg-gradient-to-r from-[#6A32EE] to-[#7D41F5] px-3.5 py-2 text-white shadow-xs ${className}`}
  >
    <div className="w-7 h-7 rounded-full bg-white flex items-center justify-center shrink-0">
      <svg viewBox="0 0 24 24" fill="none" className="w-4 h-4" aria-hidden="true">
        <path
          d="M16.5 7.5h-6a3 3 0 0 0-3 3v3a3 3 0 0 0 3 3h6"
          stroke="#6A32EE"
          strokeWidth="3.2"
          strokeLinecap="square"
        />
      </svg>
    </div>
    <span className="font-sans text-base font-bold tracking-tight">Coolify</span>
  </div>
);

export const CloudflareLogo: React.FC<{ className?: string }> = ({ className = 'w-20 h-10' }) => (
  <svg viewBox="0 0 84 38" fill="none" className={className} aria-hidden="true">
    <path
      fill="#F38020"
      d="M57.6 30.8H19.4c-4.7 0-8.6-3.7-8.6-8.3 0-4.1 3-7.5 6.9-8.1 1.3-5.9 6.5-10.4 12.9-10.4 5.9 0 11 3.9 12.6 9.2 1.1-.7 2.4-1.1 3.8-1.1 3.9 0 7.1 3.1 7.3 6.9 3.7.6 6.6 3.7 6.6 7.5 0 2.4-1.4 4.3-3.3 4.3Z"
    />
    <path
      fill="#FAAD3F"
      d="M61.2 20.8c3 .6 5.5 3.2 5.5 6.4 0 2.1-1.2 3.6-3.1 3.6H53c1.9-1.7 3.8-5.6 5.1-9.9 1-.1 2.1-.1 3.1 0Z"
    />
    <path d="M35.5 25.4h23" stroke="#FFFFFF" strokeWidth="1.9" strokeLinecap="round" />
  </svg>
);

export const UpCloudLogo: React.FC<{ className?: string }> = ({ className = 'w-8 h-7' }) => (
  <svg
    viewBox="0 0 32 26"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.1"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <path d="M9.5 21h14a5.5 5.5 0 0 0 .8-10.9A7.2 7.2 0 0 0 10.2 8a6 6 0 0 0-.7 13Z" />
    <path d="M16 17.5V10.5" />
    <path d="M12.8 13.5 16 10.3l3.2 3.2" />
  </svg>
);

export const PostgreSQLLogo: React.FC<{ className?: string }> = ({ className = 'w-9 h-9' }) => (
  <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    <path
      fill="#336791"
      stroke="currentColor"
      strokeWidth="1.1"
      strokeLinejoin="round"
      d="M16 3.8c-4.6 0-8.4 2.2-10 5.6-2.7.8-4.3 3.5-3.8 6.6.5 3.2 2.9 5.2 5.4 4.9 1 2 2.7 3.7 4.8 4.3l.4 3.9c.1.8.8 1.2 1.6 1.2h1.5c.8 0 1.3-.5 1.3-1.3v-3.6c1.5-.3 3-1.1 4.1-2.3 1.4 1.6 3.4 2 5 .9 2.4-1.5 3.8-5.1 3.5-9-.3-3.7-2.1-6.6-4.8-7.8-1.7-2.3-5.1-3.4-9-3.4Z"
    />
    <circle cx="12.5" cy="13" r="1.25" fill="#FFFFFF" />
    <circle cx="12.5" cy="13" r="0.6" fill="#161513" />
    <circle cx="19.5" cy="13" r="1.25" fill="#FFFFFF" />
    <circle cx="19.5" cy="13" r="0.6" fill="#161513" />
    <path d="M16 16v9.2" stroke="#FFFFFF" strokeWidth="1.2" strokeLinecap="round" opacity="0.8" />
    <path d="M10.5 18.7c-.8 1.5-.5 3.2.8 4" stroke="#FFFFFF" strokeWidth="1.4" strokeLinecap="round" />
    <path d="M21.5 18.7c.8 1.5.5 3.2-.8 4" stroke="#FFFFFF" strokeWidth="1.4" strokeLinecap="round" />
  </svg>
);

export const RedisLogo: React.FC<{ className?: string }> = ({ className = 'w-9 h-9' }) => (
  <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    <path fill="#A41E11" d="M16 27.6 4 22.4v-3.2l12 5.2 12-5.2v3.2l-12 5.2Z" />
    <path fill="#C62828" d="M16 22.5 4 17.3v-3.2l12 5.2 12-5.2v3.2l-12 5.2Z" />
    <path fill="#DC382D" d="M16 6.4 4 11.6l12 5.2 12-5.2L16 6.4Z" />
    <circle cx="16" cy="11.6" r="1.8" fill="#FFFFFF" />
    <path fill="#FFFFFF" d="M10 11.6 13 10.5l.5 1.8-3.5-.7Z" />
    <path fill="#FFFFFF" d="M21.5 11.6 18.5 10.5l-.5 1.8 3.5-.7Z" />
  </svg>
);

export const GitHubOctocatLogo: React.FC<{ className?: string }> = ({ className = 'w-8 h-8' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z"
    />
  </svg>
);

export const VercelTriangleLogo: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M12 3.5 22 20.5H2L12 3.5Z" />
  </svg>
);

export const OllamaServerLogo: React.FC<{ className?: string }> = ({ className = 'w-8 h-8' }) => (
  <svg viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth="1.9" className={className} aria-hidden="true">
    <rect x="4" y="4" width="20" height="5.5" rx="1.2" />
    <rect x="4" y="11.25" width="20" height="5.5" rx="1.2" />
    <rect x="4" y="18.5" width="20" height="5.5" rx="1.2" />
    <circle cx="8" cy="6.75" r="0.9" fill="currentColor" stroke="none" />
    <circle cx="8" cy="14" r="0.9" fill="currentColor" stroke="none" />
    <circle cx="8" cy="21.25" r="0.9" fill="currentColor" stroke="none" />
  </svg>
);

export const GenericSystemLogo: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <rect x="3" y="3" width="7" height="7" rx="1.2" />
    <rect x="14" y="3" width="7" height="7" rx="1.2" />
    <rect x="3" y="14" width="7" height="7" rx="1.2" />
    <rect x="14" y="14" width="7" height="7" rx="1.2" />
  </svg>
);

export const LOGO_PRESET_OPTIONS: { value: EcosystemLogoPreset; label: string }[] = [
  { value: 'openai', label: 'OpenAI' },
  { value: 'anthropic', label: 'Anthropic' },
  { value: 'gemini', label: 'Gemini' },
  { value: 'deepseek', label: 'DeepSeek' },
  { value: 'grok', label: 'Grok' },
  { value: 'hermes', label: 'Hermes Agent' },
  { value: 'coolify', label: 'Coolify Badge' },
  { value: 'cloudflare', label: 'Cloudflare' },
  { value: 'upcloud', label: 'UpCloud' },
  { value: 'postgresql', label: 'PostgreSQL' },
  { value: 'redis', label: 'Redis' },
  { value: 'github', label: 'GitHub' },
  { value: 'vercel', label: 'Vercel' },
  { value: 'ollama', label: 'Ollama' },
  { value: 'generic', label: 'Generic Grid Icon' },
];

export function renderEcosystemLogo(preset: EcosystemLogoPreset, className?: string): React.ReactNode {
  switch (preset) {
    case 'openai':
      return <OpenAILogo className={className} />;
    case 'anthropic':
      return <AnthropicLogo className={className} />;
    case 'gemini':
      return <GoogleGLogo className={className} />;
    case 'deepseek':
      return <DeepSeekLogo className={className} />;
    case 'grok':
      return <GrokLogo className={className} />;
    case 'hermes':
      return <HermesAgentLogo className={className} />;
    case 'coolify':
      return <CoolifyBadge />;
    case 'cloudflare':
      return <CloudflareLogo className={className} />;
    case 'upcloud':
      return <UpCloudLogo className={className} />;
    case 'postgresql':
      return <PostgreSQLLogo className={className} />;
    case 'redis':
      return <RedisLogo className={className} />;
    case 'github':
      return <GitHubOctocatLogo className={className} />;
    case 'vercel':
      return <VercelTriangleLogo className={className} />;
    case 'ollama':
      return <OllamaServerLogo className={className} />;
    default:
      return <GenericSystemLogo className={className} />;
  }
}
