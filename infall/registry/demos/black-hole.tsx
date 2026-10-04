import { BlackHole } from "@/components/infall-black-hole";

/* The black hole on its own, full screen, as you might put it behind your own words. Move the pointer over it: the
   camera leans toward it and the light bends anew. */
export default function BlackHoleDemo() {
  return (
    <div className="fixed inset-0 bg-black">
      <BlackHole className="absolute inset-0" settings={{ shiftY: 0.06, roll: -14, word: "INFALL" }} />
    </div>
  );
}
