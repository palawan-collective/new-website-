import { GitFork, Github, Linkedin } from 'lucide-react';
import { SocialPlatform } from '../types/site';

export function SocialPlatformIcon({ platform, className = 'w-4 h-4' }: {
  platform: SocialPlatform;
  className?: string;
}) {
  const props = { className, strokeWidth: 1.65, 'aria-hidden': true } as const;
  switch (platform) {
    case 'linkedin': return <Linkedin {...props} />;
    case 'github': return <Github {...props} />;
    case 'forgejo': return <GitFork {...props} />;
    case 'x': return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinejoin="round" {...props}>
        <path d="M4 4h4.5L20 20h-4.5L4 4Z M5 20l6.4-7.3 M13.2 10.6 19 4" />
      </svg>
    );
  }
}
