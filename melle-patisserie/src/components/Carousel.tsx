import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { ChevronLeftIcon, ChevronRightIcon } from './Icons';

/** Horizontal scroll-snap carousel with previous / next buttons (swipe on touch). */
export function Carousel({ label, children }: { label: string; children: ReactNode }) {
  const track = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ start: true, end: false });

  const update = useCallback(() => {
    const el = track.current;
    if (!el) return;
    setEdge({ start: el.scrollLeft <= 4, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4 });
  }, []);

  useEffect(() => {
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, [update, children]);

  const step = (dir: 1 | -1) => {
    const el = track.current;
    const item = el?.firstElementChild as HTMLElement | null;
    if (!el || !item) return;
    const gap = parseFloat(getComputedStyle(el).columnGap) || 0;
    el.scrollBy({ left: dir * (item.offsetWidth + gap), behavior: 'smooth' });
  };

  return (
    <div className="carousel" role="region" aria-roledescription="carousel" aria-label={label}>
      <button type="button" className="carousel__btn carousel__btn--prev" onClick={() => step(-1)} disabled={edge.start} aria-label="Previous">
        <ChevronLeftIcon />
      </button>
      <div className="carousel__track" ref={track} onScroll={update}>
        {children}
      </div>
      <button type="button" className="carousel__btn carousel__btn--next" onClick={() => step(1)} disabled={edge.end} aria-label="Next">
        <ChevronRightIcon />
      </button>
    </div>
  );
}
