"use client";

import { useEffect, useRef, useState } from "react";
import { useDesktop, useWin } from "../context";
import { useVisibilityPlayback } from "../hooks/useVisibilityPlayback";
import type { VideoItem } from "../types";

type Probe = HTMLVideoElement & { mozHasAudio?: boolean; webkitAudioDecodedByteCount?: number; audioTracks?: { length: number } };
const hasSound = (v: Probe) => !!v.mozHasAudio || (v.webkitAudioDecodedByteCount ?? 0) > 0 || (v.audioTracks?.length ?? 0) > 0;

function Speaker({ muted }: { muted: boolean }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden>
      <path className="md-fill" d="M2.5 6h2.2L8 3.2v9.6L4.7 10H2.5z" />
      {muted ? <path d="m10.5 6 4 4m0-4-4 4" /> : <path d="M10.6 5.6a3.4 3.4 0 0 1 0 4.8M12.5 3.8a6 6 0 0 1 0 8.4" />}
    </svg>
  );
}

/**
 * A muted, looping video. The poster is a plain picture until the window has landed: the <video> (and its decoder)
 * joins only then, so a burst never waits on video. On the desktop the desktop's arbiter decides when it plays
 * (on screen, uncovered, its folder open, two at most); in the expanded view it plays on its own, picking up where
 * the desktop copy was. A mute toggle appears on hover once the file turns out to have sound.
 */
export function VideoContent({ item }: { item: VideoItem }) {
  const w = useWin();
  const d = useDesktop();
  const ref = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(true);
  const [sound, setSound] = useState(false);
  const [armed, setArmed] = useState(w.expanded);
  useVisibilityPlayback(w.wkey, ref, armed && !w.expanded);

  useEffect(() => {
    if (armed || !w.shown) return;
    const t = window.setTimeout(() => setArmed(true), 1100);
    return () => clearTimeout(t);
  }, [armed, w.shown]);

  useEffect(() => {
    const v = ref.current;
    if (!v || !w.expanded) return;
    const from = d.videos.get(w.wkey);
    if (from) v.currentTime = from.currentTime;
    v.play()?.catch(() => {});
  }, [w.expanded, w.wkey, d.videos]);

  return (
    <div className="md-media" data-loaded="">
      {/* eslint-disable-next-line @next/next/no-img-element -- the poster, drawn as a picture so it is ready before the video */}
      <img className="md-img" src={item.poster} alt={armed ? "" : item.alt} width={item.width} height={item.height} decoding="async" draggable={false} />
      {armed && (
        <video
          ref={ref}
          className="md-img"
          src={item.src}
          poster={item.poster}
          muted={muted}
          loop={item.loop ?? true}
          playsInline
          preload="metadata"
          disablePictureInPicture
          aria-label={item.alt}
          onTimeUpdate={(e) => {
            if (!sound && hasSound(e.currentTarget as Probe)) setSound(true);
          }}
        />
      )}
      {sound && (
        <button
          type="button"
          className="md-mute"
          tabIndex={w.active ? 0 : -1}
          aria-pressed={!muted}
          aria-label={muted ? `Unmute ${item.title}` : `Mute ${item.title}`}
          onClick={() => setMuted((m) => !m)}
        >
          <Speaker muted={muted} />
        </button>
      )}
    </div>
  );
}
