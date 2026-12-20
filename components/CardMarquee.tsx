'use client';
import { ReactNode, useRef } from 'react';
import { useReducedMotion } from 'motion/react';

interface CardMarqueeProps<T> {
  items: T[];
  getKey: (item: T) => string;
  renderCard: (item: T) => ReactNode;
  cardWidthClass?: string;
  durationSeconds?: number;
}

export default function CardMarquee<T>({
  items,
  getKey,
  renderCard,
  cardWidthClass = 'w-[360px] sm:w-[400px]',
  durationSeconds = 60,
}: CardMarqueeProps<T>) {
  const prefersReducedMotion = useReducedMotion();
  const drag = useRef<{ pointerId: number; x: number; time: number } | null>(null);
  const dragged = useRef(false);

  if (!items.length) return null;

  if (prefersReducedMotion) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 items-stretch">
        {items.map((item) => (
          <div key={getKey(item)}>{renderCard(item)}</div>
        ))}
      </div>
    );
  }

  // Fill wide screens even when the collection has only one or two entries.
  const cycle = Array.from({ length: Math.ceil(4 / items.length) }, () => items).flat();
  const duration = durationSeconds * 1000;

  return (
    <div
      className="relative -mx-[clamp(1.25rem,4vw,4rem)] overflow-hidden pl-[clamp(1.25rem,4vw,4rem)]"
      style={{
        maskImage: 'linear-gradient(to right, transparent, black 4%, black 96%, transparent)',
        WebkitMaskImage: 'linear-gradient(to right, transparent, black 4%, black 96%, transparent)',
      }}
    >
      <div
        className="marquee-track flex items-stretch gap-5 pr-5 select-none touch-pan-y touch-pinch-zoom"
        style={{ animationDuration: `${durationSeconds}s` }}
        onDragStart={(event) => event.preventDefault()}
        onPointerDown={(event) => {
          if (!event.isPrimary || event.button !== 0) return;
          dragged.current = false;
          const track = event.currentTarget;
          const [animation] = track.getAnimations();
          if (!animation) return;
          // Capture on the original target so a tap still reaches links inside a card.
          (event.target as Element).setPointerCapture(event.pointerId);
          track.style.animationPlayState = 'paused';
          drag.current = {
            pointerId: event.pointerId,
            x: event.clientX,
            time: Number(animation.currentTime),
          };
        }}
        onPointerMove={(event) => {
          const start = drag.current;
          if (!start || event.pointerId !== start.pointerId) return;
          const distance = start.x - event.clientX;
          if (!dragged.current && Math.abs(distance) < 6) return;
          dragged.current = true;
          const track = event.currentTarget;
          const [animation] = track.getAnimations();
          if (!animation) return;
          // Scrub the existing CSS loop. Each half is one complete cycle.
          const time = start.time + distance * duration / (track.offsetWidth / 2);
          animation.currentTime = ((time % duration) + duration) % duration;
        }}
        onLostPointerCapture={(event) => {
          if (event.pointerId !== drag.current?.pointerId) return;
          drag.current = null;
          event.currentTarget.style.animationPlayState = '';
        }}
        onClickCapture={(event) => {
          if (!dragged.current || event.detail === 0) return;
          event.preventDefault();
          event.stopPropagation();
        }}
      >
        {[...cycle, ...cycle].map((item, i) => (
          <div key={`${getKey(item)}-${i}`} className={`${cardWidthClass} shrink-0`}>
            {renderCard(item)}
          </div>
        ))}
      </div>
    </div>
  );
}
