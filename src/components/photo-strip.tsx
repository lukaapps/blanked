"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

// Full-height photos that slide sideways as the page scrolls down. The section
// is as tall as the distance the strip has to travel, and pins while it moves.
export function PhotoStrip({ photos }: { photos: string[] }) {
  const section = useRef<HTMLDivElement>(null);
  const pinned = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [travel, setTravel] = useState(0);

  useEffect(() => {
    const s = section.current;
    const p = pinned.current;
    const t = track.current;
    if (!s || !p || !t) return;

    let distance = 0;
    let frame = 0;
    const move = () => {
      frame = 0;
      const offset = p.getBoundingClientRect().top - s.getBoundingClientRect().top;
      t.style.transform = `translate3d(${-Math.min(Math.max(offset, 0), distance)}px,0,0)`;
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(move);
    };
    const measure = () => {
      distance = Math.max(t.scrollWidth - s.clientWidth, 0);
      setTravel(distance);
      onScroll();
    };

    const observer = new ResizeObserver(measure);
    observer.observe(s);
    observer.observe(t);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div
      ref={section}
      style={{ height: `calc(100svh - var(--nav) + ${travel}px)` }}
    >
      <div
        ref={pinned}
        className="sticky top-[var(--nav)] h-[calc(100svh-var(--nav))] overflow-hidden"
      >
        <div ref={track} className="flex h-full w-max will-change-transform">
          {photos.map((src, i) => (
            <div
              key={src}
              className={`relative h-full shrink-0 bg-divider ${
                i === photos.length - 1 ? "w-[100svh]" : "w-[73svh]"
              }`}
            >
              <Image src={src} alt="" fill sizes="100vh" className="object-cover" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
