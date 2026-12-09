import React from 'react';
import { Github, Linkedin } from 'lucide-react';
import { SocialPlatform } from '../types/site';

interface IconProps {
  className?: string;
}

export const ForgejoIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.75"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <circle cx="7" cy="18" r="2.5" />
    <circle cx="7" cy="6" r="2.5" />
    <circle cx="17" cy="8" r="2.5" />
    <path d="M7 8.5v7" />
    <path d="M7 15c0-3.5 3-4.5 10-4.5" />
  </svg>
);

export const XComIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.75"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <path d="M4 4l16 16" />
    <path d="M20 4L4 20" />
  </svg>
);

export const SocialPlatformIcon: React.FC<{
  platform: SocialPlatform;
  className?: string;
}> = ({ platform, className = 'w-4 h-4' }) => {
  switch (platform) {
    case 'linkedin':
      return <Linkedin className={className} strokeWidth={1.75} />;
    case 'github':
      return <Github className={className} strokeWidth={1.75} />;
    case 'forgejo':
      return <ForgejoIcon className={className} />;
    case 'x':
      return <XComIcon className={className} />;
  }
};
