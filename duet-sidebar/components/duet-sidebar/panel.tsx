"use client";

import { animate, motion, useMotionValue, usePresence, useTransform, type AnimationPlaybackControls } from "motion/react";
import * as React from "react";
import { useDuet } from "./context";
import { Slab } from "./glass";
import { useIsoLayoutEffect } from "./hooks/use-controllable";
import { useSheen } from "./hooks/use-sheen";
import { MenuContent } from "./menu";
import { FOLD, UNFURL } from "./springs";

const clamp = (v: number) => Math.min(1, Math.max(0, v));

/**
 * The wide slab beside the dock. It unfurls from the corner nearest the brand mark (a clip that grows, the glass
 * fading in over the first 40 %, an 18 px slide) and folds back the same way, with the content fading first.
 */
export function Panel() {
  const ctx = useDuet();
  const { dom, edge, reduced } = ctx;
  const [isPresent, safeToRemove] = usePresence();
  // An open that the user asked for unfurls; a panel that is simply there on load (pinned, defaultOpen) does not.
  const [entrance] = React.useState(() => ctx.openCount > 0);
  const animated = entrance && !reduced;

  const reveal = useMotionValue(animated ? 0 : 1);
  const fade = useMotionValue(entrance && reduced ? 0 : 1);
  const sign = edge === "left" ? 1 : -1;
  const x = useMotionValue(animated ? -18 * sign : 0);
  const scaleX = useMotionValue(1);
  const contentOpacity = useMotionValue(1);
  const contentY = useMotionValue(0);

  const clip = useTransform(() => {
    const r = clamp(reveal.get());
    if (r >= 1) return "none";
    const p = `${((1 - r) * 100).toFixed(3)}%`;
    return edge === "left" ? `inset(0 ${p} ${p} 0 round 32px)` : `inset(0 0 ${p} ${p} round 32px)`;
  });
  const glassOpacity = useTransform(() => clamp(reveal.get() / 0.4) * fade.get());
  const shadowOpacity = useTransform(() => clamp((reveal.get() - 0.5) / 0.5) * fade.get());
  const bodyOpacity = useTransform(() => contentOpacity.get() * fade.get());

  const sheen = useSheen(dom.getter("panel"), ctx.fine && !reduced);
  const anims = React.useRef<AnimationPlaybackControls[]>([]);

  useIsoLayoutEffect(() => {
    if (!entrance) return;
    if (reduced) {
      anims.current = [animate(fade, 1, { duration: 0.16, ease: "easeOut" })];
    } else {
      anims.current = [animate(reveal, 1, UNFURL), animate(x, 0, UNFURL)];
    }
    return () => anims.current.forEach((a) => a.stop());
  }, []);

  React.useEffect(() => {
    if (isPresent) return;
    anims.current.forEach((a) => a.stop());
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      safeToRemove?.();
    };
    if (reduced) {
      const a = animate(fade, 0, { duration: 0.16, ease: "easeIn" });
      a.then(finish);
      return () => a.stop();
    }
    const squash = dom.squash();
    const list: AnimationPlaybackControls[] = [
      animate(contentOpacity, 0, { duration: 0.12, ease: "easeIn" }),
      animate(contentY, 6, { duration: 0.12, ease: "easeIn" }),
    ];
    const timer = window.setTimeout(() => {
      list.push(animate(reveal, 0, FOLD), animate(x, -12 * sign, FOLD));
      if (squash) list.push(animate(scaleX, 0.96, FOLD));
    }, 60);
    const unsub = reveal.on("change", (r) => {
      if (r <= 0.012) finish();
    });
    const fallback = window.setTimeout(finish, 700);
    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(fallback);
      unsub();
      list.forEach((a) => a.stop());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPresent]);

  return (
    <Slab
      ref={dom.ref("panel")}
      className="duet-panel"
      id={ctx.ids.panel}
      role="region"
      aria-label={ctx.labels.menu}
      sheen={sheen}
      clip={clip}
      glassOpacity={glassOpacity}
      shadowOpacity={shadowOpacity}
      style={{ x, scaleX, transformOrigin: edge === "left" ? "left center" : "right center" }}
      inert={!isPresent || undefined}
    >
      <motion.div className="duet-panel-inner" style={{ opacity: bodyOpacity, y: contentY }}>
        <MenuContent variant="panel" entrance={animated} />
      </motion.div>
    </Slab>
  );
}
