import Image from "next/image";
import { hero } from "@/lib/marketly/data/copy";

/**
 * What stands in for the 3D Earth without WebGL or on a low-memory device: a looping clip when one is supplied in
 * data/copy.ts (`hero.earthFallback`), otherwise the rendered still.
 */
export function EarthFallbackVideo({ className }: { className?: string }) {
  const { poster, mp4, webm } = hero.earthFallback;
  if (!mp4 && !webm) {
    return (
      <div className={className} aria-hidden>
        <Image src={poster} alt="" fill sizes="100vw" priority className="object-cover object-top" />
      </div>
    );
  }
  return (
    <div className={className} aria-hidden>
      <video autoPlay muted loop playsInline poster={poster} className="h-full w-full object-cover object-top">
        {webm && <source src={webm} type="video/webm" />}
        {mp4 && <source src={mp4} type="video/mp4" />}
      </video>
    </div>
  );
}
