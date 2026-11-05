"use client";

import { useState } from "react";
import { Floodlit } from "../../registry/floodlit";
import { varsaShoes } from "../../registry/demos/varsa-data";

/** For proofs only: the first add is rejected, so the pill's error state can be tested. */
export default function Lab() {
  const [failed, setFailed] = useState(false);
  return (
    <Floodlit
      shoes={varsaShoes}
      theme="dark"
      eyebrow="The night session"
      heading="Lab"
      onAddToBag={async () => {
        await new Promise((r) => setTimeout(r, 120));
        if (!failed) {
          setFailed(true);
          throw new Error("The shop did not answer. Your size is still chosen.");
        }
      }}
    />
  );
}
