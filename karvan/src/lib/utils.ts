import { createCn } from "cn/config"

/**
 * Class merger for Tailwind (shadcn's `cn` engine), taught Karvan's own scale names so `rounded-card` wins over
 * `rounded-lg` and `shadow-elevated` over `shadow-sm`. tsconfig.json maps the bare "cn" import to this file, so the
 * shadcn components in components/ui use the same merger.
 */
export const cn = createCn({
  extend: {
    theme: { radius: ["control", "card", "media"] },
    classGroups: {
      "font-family": [{ font: ["display", "mono-num"] }],
    },
  },
})
