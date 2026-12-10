import React, { useCallback, useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ChevronLeft, ChevronRight, Image as ImageIcon, X } from 'lucide-react';
import { GalleryConfig } from '../types/site';

interface GallerySectionProps {
  config: GalleryConfig;
  archive?: boolean;
}

export const GallerySection: React.FC<GallerySectionProps> = ({ config, archive = false }) => {
  const prefersReducedMotion = useReducedMotion();
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  type Photo = {id:string; src:string; fullSrc:string; caption:string; collection:string; featured:boolean};
  const [photos,setPhotos]=useState<Photo[]>([]);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState(false);
  const [limit,setLimit]=useState(24);
  const [collection,setCollection]=useState('');
  useEffect(()=>{
    let cancelled=false;
    const load=()=>fetch('/api/gallery',{cache:'no-store'}).then(async r=>{
      if(!r.ok)throw Error('Gallery unavailable');
      const data=await r.json();
      if(!Array.isArray(data.images))throw Error('Invalid gallery');
      if(!cancelled){setPhotos(data.images);setError(false)}
    }).catch(()=>{if(!cancelled)setError(true)}).finally(()=>{if(!cancelled)setLoading(false)});
    void load();
    window.addEventListener('gallery-updated',load);
    return()=>{cancelled=true;window.removeEventListener('gallery-updated',load)};
  },[]);
  const collections=[...new Set(photos.map(p=>p.collection).filter(Boolean))];
  const visibleImages=archive?photos.filter(p=>!collection||p.collection===collection):[...photos.filter(p=>p.featured),...photos.filter(p=>!p.featured)].slice(0,4);

  const closeLightbox = useCallback(() => setLightboxIndex(null), []);
  const stepLightbox = useCallback(
    (dir: 1 | -1) => {
      setLightboxIndex((prev) => {
        if (prev === null || visibleImages.length === 0) return prev;
        return (prev + dir + visibleImages.length) % visibleImages.length;
      });
    },
    [visibleImages.length]
  );

  useEffect(() => {
    if (lightboxIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeLightbox();
      else if (e.key === 'ArrowRight') stepLightbox(1);
      else if (e.key === 'ArrowLeft') stepLightbox(-1);
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [lightboxIndex !== null, closeLightbox, stepLightbox]);

  const current = lightboxIndex !== null ? visibleImages[lightboxIndex] : undefined;

  return (
    <section
      id="gallery"
      className="scroll-mt-[128px] max-w-[1200px] mx-auto px-5 sm:px-8 py-10 sm:py-14 border-b border-[#DED5C3] dark:border-[#1B1F28]"
    >
      <div className="mb-6">
        {archive && <a href="/#gallery" className="inline-block mb-5 text-sm underline text-[#D6001C]">Back to Field Notes</a>}
        <p className="font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.22em] text-[#8A6820] dark:text-[#C4A35A] mb-3">
          {config.kicker}
        </p>
        <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#161513] dark:text-[#E8DFC8] leading-tight">
          {archive ? "Photo archive" : config.heading}
        </h2>
        <div className="mt-3 w-10 h-[3px] bg-[#D6001C] dark:bg-[#E60023]" aria-hidden="true" />
      </div>

      {!archive && photos.length > 0 && <a href="/gallery" className="inline-flex mb-5 text-sm font-medium text-[#D6001C] dark:text-[#E8DFC8] underline underline-offset-4">View all {photos.length} photographs</a>}
      {archive && collections.length > 0 && <div className="flex flex-wrap gap-2 mb-5">{['',...collections].map(c=><button type="button" key={c} onClick={()=>{setCollection(c);setLimit(24)}} className={'border border-[#CBBFA8] dark:border-[#282520] px-3 py-2 text-xs '+(collection===c?'bg-[#161513] text-[#F5F0E6] dark:bg-[#C4A35A] dark:text-black':'')}>{c||'All photographs'}</button>)}</div>}
      {loading ? <p className="text-sm">Loading photographs…</p> : error ? <p role="alert" className="text-sm">Gallery temporarily unavailable.</p> : visibleImages.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[#C9BEA8] dark:border-[#2A3040] px-6 py-14 flex flex-col items-center justify-center text-center">
          <ImageIcon className="w-8 h-8 text-[#8A6820] dark:text-[#C4A35A]" aria-hidden="true" />
          <p className="mt-4 font-display text-xl font-semibold text-[#161513] dark:text-[#E8DFC8]">
            Field photographs will live here.
          </p>
          <p className="mt-1.5 text-sm text-[#5A5347] dark:text-[#9E9482] max-w-md">
            Photographs from the field will be published here.
          </p>
        </div>
      ) : (
        <div className={archive ? "grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3" : "grid grid-cols-2 lg:grid-cols-4 gap-3"}>
          {visibleImages.slice(0, archive ? limit : 4).map((image, idx) => (
            <motion.button
              key={image.id}
              type="button"
              onClick={() => setLightboxIndex(idx)}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.3, delay: prefersReducedMotion ? 0 : Math.min(idx * 0.03, 0.3) }}
              className="w-full min-w-0 block text-left group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D6001C] dark:focus-visible:ring-[#E60023] rounded-md"
              aria-label={image.caption ? `View photo: ${image.caption}` : 'View photo'}
            >
              <span className="block aspect-[4/3] overflow-hidden rounded-md border border-[#DED5C3] dark:border-[#222733]">
                <img
                  src={image.src}
                  alt={image.caption || 'Field photograph'}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                />
              </span>
              {image.caption.trim() && (
                <span className="block mt-1.5 text-xs leading-snug text-[#5A5347] dark:text-[#9E9482]">
                  {image.caption}
                </span>
              )}
            </motion.button>
          ))}
        </div>
      )}

      {archive && visibleImages.length > limit && <button type="button" onClick={()=>setLimit(n=>n+24)} className="mt-6 px-5 py-2 border border-[#CBBFA8] dark:border-[#282520] text-sm">Load more ({visibleImages.length-limit} remaining)</button>}

      {current && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-label={current.caption || 'Photo viewer'}
          onClick={closeLightbox}
        >
          <button
            type="button"
            onClick={closeLightbox}
            aria-label="Close photo viewer"
            className="absolute top-4 right-4 w-10 h-10 inline-flex items-center justify-center rounded-md border border-[#E8DFC8]/40 text-[#E8DFC8] hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          {visibleImages.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  stepLightbox(-1);
                }}
                aria-label="Previous photo"
                className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 w-10 h-10 inline-flex items-center justify-center rounded-full border border-[#E8DFC8]/40 text-[#E8DFC8] hover:bg-white/10 cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  stepLightbox(1);
                }}
                aria-label="Next photo"
                className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 w-10 h-10 inline-flex items-center justify-center rounded-full border border-[#E8DFC8]/40 text-[#E8DFC8] hover:bg-white/10 cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </>
          )}
          <figure
            className="max-w-[94vw] flex flex-col items-center"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={current.fullSrc}
              alt={current.caption || 'Field photograph'}
              referrerPolicy="no-referrer"
              className="max-h-[80vh] w-auto max-w-full object-contain rounded-md"
            />
            <figcaption className="mt-3 flex items-center gap-3 text-sm text-[#E8DFC8]">
              {current.caption.trim() && <span>{current.caption}</span>}
              {visibleImages.length > 1 && (
                <span className="font-mono text-[11px] text-[#9E9482]">
                  {(lightboxIndex ?? 0) + 1} / {visibleImages.length}
                </span>
              )}
            </figcaption>
          </figure>
        </div>
      )}
    </section>
  );
};
