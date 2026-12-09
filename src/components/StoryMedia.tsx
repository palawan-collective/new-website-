import { useEffect, useState } from 'react';
import type { StoryMedia as Media } from '../types/site';
import { getStoryMedia } from '../data/storyMedia';

export function StoryMedia({ media, className, file }: { media: Media; className?: string; file?: File }) {
  const [preview, setPreview] = useState<{ source: Media['source']; file?: File; url?: string }>();
  const source = media.source;
  useEffect(() => {
    if (source.kind === 'url') return;
    let active = true;
    let objectUrl: string | undefined;
    (file ? Promise.resolve(file) : getStoryMedia(source.key)).then(blob => {
      if (!active) return;
      if (blob) objectUrl = URL.createObjectURL(blob);
      setPreview({ source, file, url: objectUrl });
    }).catch(() => {
      if (active) setPreview({ source, file });
    });
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [source, file]);

  const currentPreview = preview?.source === source && preview.file === file ? preview : undefined;
  const url = source.kind === 'url' ? source.url : currentPreview?.url;
  if (!url) return currentPreview ? <p className="text-sm">Media unavailable in this browser.</p> : null;

  return media.kind === 'video'
    ? <video src={url} controls playsInline preload="metadata" aria-label={media.alt || 'Story video'} className={className} />
    : <img src={url} alt={media.alt} loading="lazy" className={className} />;
}
