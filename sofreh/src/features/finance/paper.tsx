"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

const A4 = 794;

/** Shows an A4 page (210 mm ≈ 794 px) shrunk to fit its column, keeping its proportions and real layout. */
export function Paper({ children, width = A4 }: { children: ReactNode; width?: number }) {
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ scale: 1, height: 0 });
  useEffect(() => {
    const o = outer.current;
    const i = inner.current;
    if (!o || !i) return;
    const measure = () => {
      const scale = Math.min(1, o.clientWidth / width);
      setBox({ scale, height: i.offsetHeight * scale });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(o);
    ro.observe(i);
    return () => ro.disconnect();
  }, [width]);
  return (
    <div ref={outer} className="w-full" style={{ height: box.height || undefined }}>
      <div ref={inner} className="origin-top-left shadow-[0_18px_50px_-24px_rgb(40_20_0/0.45)] ring-1 ring-black/5 rtl:origin-top-right" style={{ width, transform: `scale(${box.scale})` }}>
        {children}
      </div>
    </div>
  );
}
