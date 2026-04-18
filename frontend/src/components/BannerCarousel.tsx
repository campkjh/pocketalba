import { useState, useEffect, useCallback, useRef } from 'react';

interface Banner {
  id: string;
  imageUrl: string;
  linkUrl?: string;
  title?: string;
}

interface Props {
  banners: Banner[];
  autoPlayMs?: number;
}

const PEEK = 20;
const GAP = 8;

export default function BannerCarousel({ banners, autoPlayMs = 3000 }: Props) {
  const [current, setCurrent] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(0);
  const touchStartX = useRef(0);
  const isDragging = useRef(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(entries => {
      setContainerWidth(entries[0].contentRect.width);
    });
    ro.observe(el);
    setContainerWidth(el.offsetWidth);
    return () => ro.disconnect();
  }, []);

  const go = useCallback((index: number) => {
    setCurrent((index + banners.length) % banners.length);
  }, [banners.length]);

  const next = useCallback(() => go(current + 1), [current, go]);
  const prev = useCallback(() => go(current - 1), [current, go]);

  useEffect(() => {
    if (banners.length <= 1) return;
    const t = setInterval(next, autoPlayMs);
    return () => clearInterval(t);
  }, [banners.length, next, autoPlayMs]);

  if (banners.length === 0) return null;

  const itemWidth = Math.max(0, containerWidth - PEEK * 2);
  const translateX = current * (itemWidth + GAP);

  return (
    <div
      ref={containerRef}
      className="relative overflow-hidden cursor-grab active:cursor-grabbing select-none"
      onTouchStart={e => {
        touchStartX.current = e.touches[0].clientX;
        isDragging.current = false;
      }}
      onTouchMove={e => {
        if (Math.abs(e.touches[0].clientX - touchStartX.current) > 10) isDragging.current = true;
      }}
      onTouchEnd={e => {
        if (!isDragging.current) return;
        const delta = e.changedTouches[0].clientX - touchStartX.current;
        if (delta < -60) next();
        else if (delta > 60) prev();
      }}
    >
      {/* Track */}
      <div
        className="flex transition-transform duration-[450ms] ease-[cubic-bezier(0.25,0.46,0.45,0.94)]"
        style={{
          paddingLeft: `${PEEK}px`,
          gap: `${GAP}px`,
          transform: `translateX(-${translateX}px)`,
        }}
      >
        {banners.map((banner, i) => (
          <a
            key={banner.id}
            href={banner.linkUrl || '#'}
            target={banner.linkUrl ? '_blank' : '_self'}
            rel="noreferrer"
            className="flex-shrink-0 relative block rounded-lg overflow-hidden"
            style={{ width: itemWidth > 0 ? `${itemWidth}px` : '100%' }}
            draggable={false}
            onClick={e => { if (isDragging.current) e.preventDefault(); }}
          >
            {/* 704:126 aspect ratio */}
            <div className="relative w-full" style={{ paddingBottom: `${(126 / 704) * 100}%` }}>
              <img
                src={banner.imageUrl}
                alt={banner.title || ''}
                className="absolute inset-0 w-full h-full object-cover"
                draggable={false}
              />
              {/* Dim overlay: 현재 배너 20%, 좌우 배너 60% */}
              <div
                className="absolute inset-0 pointer-events-none transition-opacity duration-300"
                style={{ backgroundColor: `rgba(0,0,0,${i === current ? 0.2 : 0.6})` }}
              />
              {/* Count badge — 현재 배너에만 표시 */}
              {i === current && banners.length > 1 && (
                <div className="absolute top-2 right-3 bg-black/40 backdrop-blur-sm text-white text-xs px-2 py-0.5 rounded-full z-10">
                  {current + 1} / {banners.length}
                </div>
              )}
            </div>
          </a>
        ))}
      </div>

      {/* Arrow buttons — desktop only */}
      {banners.length > 1 && (
        <>
          <button
            onClick={e => { e.preventDefault(); prev(); }}
            className="hidden md:flex absolute left-8 top-1/2 -translate-y-1/2 w-8 h-8 bg-black/30 backdrop-blur-sm text-white rounded-full items-center justify-center hover:bg-black/50 transition-colors z-10 text-xl leading-none"
            aria-label="이전"
          >‹</button>
          <button
            onClick={e => { e.preventDefault(); next(); }}
            className="hidden md:flex absolute right-8 top-1/2 -translate-y-1/2 w-8 h-8 bg-black/30 backdrop-blur-sm text-white rounded-full items-center justify-center hover:bg-black/50 transition-colors z-10 text-xl leading-none"
            aria-label="다음"
          >›</button>
        </>
      )}

      {/* Progress dots */}
      {banners.length > 1 && (
        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1.5 z-10">
          {banners.map((_, i) => (
            <button
              key={i}
              onClick={() => go(i)}
              className={`rounded-full transition-all duration-300 ${i === current ? 'w-5 h-1.5 bg-white' : 'w-1.5 h-1.5 bg-white/50'}`}
              aria-label={`슬라이드 ${i + 1}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
