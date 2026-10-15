"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import { hero } from "@/lib/marketly/data/copy";

/**
 * The platform demo inside the glass frame: a looping muted clip that plays only while at least half of it is on
 * screen. Without clips (data/copy.ts, `hero.platformDemo`) the poster shows on its own.
 */
export function PlatformVideo({ className }: { className?: string }) {
  const { poster, mp4, webm } = hero.platformDemo;
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.intersectionRatio >= 0.5) void video.play().catch(() => {});
        else video.pause();
      },
      { threshold: [0, 0.5, 1] },
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, []);

  if (!mp4 && !webm) {
    return <Image src={poster} alt="The Marketly charting platform" width={2310} height={1300} priority className={className} />;
  }
  return (
    <video ref={ref} muted loop playsInline preload="metadata" poster={poster} className={className} width={2310} height={1300}>
      {webm && <source src={webm} type="video/webm" />}
      {mp4 && <source src={mp4} type="video/mp4" />}
    </video>
  );
}
