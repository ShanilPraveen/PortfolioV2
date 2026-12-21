'use client';

import { useEffect, useRef } from 'react';

type Variant = 'projects' | 'blogs' | 'publications';

// Vertical distances are in pixels. Horizontal positions are fractions of page width.
type ContourPath = {
  start: number;
  end?: number;
  phase: number;
  origin: number;
  radius: number;
  center: number;
  amplitude: number;
  entry?: number;
};

const paths: Record<Variant, ContourPath[]> = {
  projects: [
    { start: 0, phase: 0.9, origin: 240, radius: 216, center: 0.34, amplitude: -0.30 },
    { start: 85, phase: -1.1, origin: 410, radius: 278, center: 0.68, amplitude: 0.28, entry: 0.42 },
    { start: 440, end: 1340, phase: 1.8, origin: 890, radius: 150, center: 0.025, amplitude: 0.225 },
  ],
  blogs: [
    { start: 0, phase: -0.8, origin: 295, radius: 196, center: 0.57, amplitude: 0.39 },
    { start: 45, phase: 1.2, origin: 330, radius: 310, center: 0.28, amplitude: -0.23, entry: -0.52 },
    { start: 395, end: 1535, phase: 0.4, origin: 965, radius: 185, center: 0.97, amplitude: -0.28 },
  ],
  publications: [
    { start: 0, phase: -1.5, origin: 165, radius: 325, center: 0.48, amplitude: -0.38 },
    { start: 0, phase: 0.6, origin: 390, radius: 248, center: 0.61, amplitude: 0.32 },
    { start: 515, end: 2015, phase: 2.3, origin: 1265, radius: 245, center: 0.04, amplitude: 0.32 },
  ],
};

export default function ContourBackground({ variant }: { variant: Variant }) {
  const layer = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const field = layer.current;
    const canvas = field?.querySelector('canvas');
    const context = canvas?.getContext('2d');
    if (!field || !canvas || !context) return;

    const heading = field.parentElement?.querySelector('h1');
    const header = heading?.parentElement;
    if (!heading || !header) return;

    const motion = window.matchMedia('(prefers-reduced-motion: no-preference)');
    const mouse = window.matchMedia('(hover: hover) and (pointer: fine)');
    const ink = variant === 'blogs' ? '66, 203, 228' : '129, 140, 248';
    let frame = 0;
    let pointerX = 0;
    let pointerY = 0;
    let width = 0;
    let height = 0;
    const clearances: DOMRect[] = [];

    function paint() {
      frame = 0;
      if (!field || !canvas || !context) return;
      const bounds = field.getBoundingClientRect();
      const scroll = Math.max(0, -bounds.top);
      const mobile = width < 640;
      const moving = motion.matches;
      const lines = mobile ? 4 : 10;
      const drift = moving ? scroll * 0.0016 : 0;
      const end = bounds.height;
      canvas.style.transform = `translateY(${scroll}px)`;
      context.clearRect(0, 0, width, height);
      if (scroll >= end) return;

      const gradient = context.createLinearGradient(0, -scroll, 0, end - scroll);
      gradient.addColorStop(0, `rgba(${ink}, 0.38)`);
      gradient.addColorStop(1 - Math.min(1, 160 / end), `rgba(${ink}, 0.38)`);
      gradient.addColorStop(1, `rgba(${ink}, 0)`);
      for (const group of paths[variant]) {
        const { start, phase } = group;
        const groupEnd = Math.min(group.end ?? end, end);
        const stop = Math.min(groupEnd, scroll + height);
        if (stop <= Math.max(start, scroll)) continue;
        const front = scroll + height * (0.48 + 0.16 * Math.sin(phase + drift)) + pointerY;
        for (let i = 0; i < lines; i++) {
          const t = i / (lines - 1) - 0.5;
          const tip = front + t * 95;
          const xAt = (pageY: number) => {
            const angle = (pageY - group.origin) / group.radius;
            const center = group.center + group.amplitude * Math.cos(angle);
            const entry = (group.entry ?? 0) * Math.max(0, 1 - pageY / group.origin) ** 2;
            const spread = Math.min(180, width * 0.3) * (0.76 + 0.30 * Math.sin(angle + phase));
            const sway = moving ? 0.032 * width * Math.sin(drift + phase) + pointerX : 0;
            return width * (center + entry) + t * spread + sway * Math.min(1, pageY / 420);
          };

          context.strokeStyle = gradient;
          context.lineWidth = mobile ? 0.85 : 1;
          context.beginPath();
          for (let y = Math.max(start, scroll); y < stop; y += 4) {
            context.lineTo(xAt(y), y - scroll);
          }
          context.lineTo(xAt(stop), stop - scroll);
          context.stroke();

          if (moving && tip > start + 40 && tip < groupEnd - 40) {
            const light = context.createLinearGradient(0, tip - scroll - 130, 0, tip - scroll);
            light.addColorStop(0, 'rgba(103, 232, 249, 0)');
            light.addColorStop(1, 'rgba(103, 232, 249, 0.85)');
            context.strokeStyle = light;
            context.beginPath();
            for (let y = Math.max(start, tip - 130); y < tip; y += 4) {
              context.lineTo(xAt(y), y - scroll);
            }
            context.lineTo(xAt(tip), tip - scroll);
            context.stroke();
            if (i === lines / 2) {
              context.beginPath();
              context.arc(xAt(tip), tip - scroll, mobile ? 1.5 : 2, 0, Math.PI * 2);
              context.fillStyle = '#a5f3fc';
              context.shadowColor = '#22d3ee';
              context.shadowBlur = 9;
              context.fill();
              context.shadowBlur = 0;
            }
          }
        }
      }

      // Fade out only behind the header content, leaving card gaps open.
      context.save();
      context.globalCompositeOperation = 'destination-out';
      context.fillStyle = '#000';
      for (const rect of clearances) {
        if (rect.bottom + 50 < scroll) continue;
        for (let pad = 48; pad >= 12; pad -= 3) {
          context.globalAlpha = 3 / (pad - 9);
          context.beginPath();
          context.roundRect(rect.x - pad, rect.y - scroll - pad, rect.width + 2 * pad, rect.height + 2 * pad, pad);
          context.fill();
        }
      }
      context.restore();
    }

    function schedule() {
      if (!frame) frame = requestAnimationFrame(paint);
    }

    function resize() {
      if (!field || !canvas || !context) return;
      width = field.clientWidth;
      height = window.innerHeight;
      if (!header || !heading) return;
      clearances.length = 0;
      const fieldBounds = field.getBoundingClientRect();
      const containerTop = header.parentElement!.getBoundingClientRect().top;
      const headerBounds = header.getBoundingClientRect();
      const range = document.createRange();
      for (const text of header.querySelectorAll('h1, p, div > svg')) {
        if (text.tagName === 'svg') range.selectNode(text);
        else range.selectNodeContents(text);
        const rect = range.getBoundingClientRect();
        const top = containerTop - fieldBounds.top + header.offsetTop + rect.top - headerBounds.top;
        clearances.push(new DOMRect(rect.left - fieldBounds.left, top, rect.width, rect.height + 24));
      }
      const scale = Math.min(window.devicePixelRatio, 2);
      canvas.width = width * scale;
      canvas.height = height * scale;
      canvas.style.height = `${height}px`;
      context.setTransform(scale, 0, 0, scale, 0, 0);
      schedule();
    }

    function move(event: PointerEvent) {
      if (!motion.matches || !mouse.matches || event.pointerType !== 'mouse') return;
      pointerX = (event.clientX / width - 0.5) * 24;
      pointerY = (event.clientY / height - 0.5) * 90;
      schedule();
    }

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(field);
    observer.observe(header);
    observer.observe(heading);
    document.fonts.addEventListener('loadingdone', resize);
    window.addEventListener('resize', resize);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('pointermove', move, { passive: true });
    motion.addEventListener('change', schedule);
    return () => {
      observer.disconnect();
      document.fonts.removeEventListener('loadingdone', resize);
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('pointermove', move);
      motion.removeEventListener('change', schedule);
    };
  }, [variant]);

  return (
    <div ref={layer} aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <canvas className="absolute top-0 left-0 w-full" />
    </div>
  );
}
