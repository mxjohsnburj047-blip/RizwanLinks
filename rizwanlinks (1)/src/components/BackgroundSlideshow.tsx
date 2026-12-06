import { useEffect, useMemo, useState } from 'react';
import type { BackgroundImageItem, SiteSettings } from '../types/referral';
import { isSafeHttpUrl } from '../lib/validation';

interface BackgroundSlideshowProps {
  settings: SiteSettings;
  images: BackgroundImageItem[];
}

export function BackgroundSlideshow({
  settings,
  images,
}: BackgroundSlideshowProps) {
  const activeSlides = useMemo(
    () =>
      images.filter(
        (img) => img.is_enabled && isSafeHttpUrl(img.image_url)
      ),
    [images]
  );

  const [currentIndex, setCurrentIndex] = useState(0);
  const [failedIds, setFailedIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (currentIndex >= activeSlides.length) {
      setCurrentIndex(0);
    }
  }, [activeSlides.length, currentIndex]);

  useEffect(() => {
    if (!settings.slideshow_enabled || activeSlides.length <= 1) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const intervalMs = settings.slideshow_interval_seconds * 1000;
    const timer = window.setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % activeSlides.length);
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [
    settings.slideshow_enabled,
    settings.slideshow_interval_seconds,
    activeSlides.length,
  ]);

  const showSlideshow =
    settings.slideshow_enabled && activeSlides.length > 0;
  const clampedOpacity = Math.min(85, Math.max(5, settings.background_opacity)) / 100;
  const clampedBlur = Math.min(24, Math.max(0, settings.background_blur));

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none select-none overflow-hidden bg-[#0D0B16]"
    >
      {/* Animated Full-Screen Slideshow Images */}
      {showSlideshow &&
        activeSlides.map((slide, idx) => {
          if (failedIds[slide.id]) return null;
          const isCurrent = idx === currentIndex;
          return (
            <div
              key={slide.id}
              className="absolute inset-0 transition-opacity duration-1000 ease-in-out"
              style={{
                opacity: isCurrent ? clampedOpacity : 0,
              }}
            >
              <img
                src={slide.image_url}
                alt=""
                referrerPolicy="no-referrer"
                onError={() =>
                  setFailedIds((prev) => ({ ...prev, [slide.id]: true }))
                }
                className="w-full h-full object-cover"
                style={{
                  filter: clampedBlur > 0 ? `blur(${clampedBlur}px)` : undefined,
                  transform: 'scale(1.06)',
                }}
              />
            </div>
          );
        })}

      {/* Readability Dark Scrim & Subtle Purple Architectural Glow */}
      <div
        className={`absolute inset-0 ${
          showSlideshow
            ? 'bg-gradient-to-b from-[#0D0B16]/75 via-[#0D0B16]/60 to-[#0D0B16]/85'
            : 'bg-transparent'
        }`}
      />
      <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-[780px] h-[420px] rounded-full bg-[#8B5CF6]/15 blur-[130px]" />
      <div className="absolute top-[45%] -right-40 w-[440px] h-[440px] rounded-full bg-[#A78BFA]/[0.07] blur-[140px]" />
    </div>
  );
}
