import React, { useEffect } from 'react';
import { X } from 'lucide-react';

interface Props {
  src: string;
  alt: string;
  caption?: string;
  onClose: () => void;
}

/**
 * Full-screen photo viewer. Opened by clicking any photograph on the site so
 * readers can actually see the detail instead of squinting at a thumbnail.
 */
export const PhotoLightbox: React.FC<Props> = ({ src, alt, caption, onClose }) => {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={alt || 'Photograph'}
      className="fixed inset-0 z-[120] flex flex-col items-center justify-center bg-[#080808]/92 p-3 sm:p-6"
      onClick={onClose}
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Close photo"
        className="absolute right-3 top-3 inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 sm:right-5 sm:top-5"
      >
        <X className="h-5 w-5" />
      </button>
      <img
        src={src}
        alt={alt}
        onClick={(event) => event.stopPropagation()}
        className="max-h-[88vh] max-w-full cursor-default object-contain shadow-2xl"
      />
      {caption && (
        <p className="mt-3 max-w-[70ch] text-center text-sm leading-relaxed text-white/75">
          {caption}
        </p>
      )}
    </div>
  );
};
