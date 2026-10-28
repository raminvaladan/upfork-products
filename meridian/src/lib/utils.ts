import { createCn } from "cn/config"

/**
 * Class merger for Tailwind (shadcn's `cn` engine), taught Meridian's own utility names.
 *
 * The default merger only knows Tailwind's built-in scales, so it would read `text-caption` as a text colour and
 * drop it from `cn("text-caption", "text-muted-foreground")`, and never let `p-card` win over `p-4`. Every name
 * added to the theme in globals.css as a font size or a spacing step belongs in this list.
 *
 * tsconfig.json maps the bare "cn" import to this file, so the shadcn components in components/ui (which import
 * `{ cn } from "cn"`) use this configured merger too.
 */
export const cn = createCn({
  extend: {
    theme: { spacing: ["card", "row"] },
    classGroups: {
      "font-size": [
        {
          text: [
            "display",
            "h1",
            "h2",
            "card-title",
            "kpi",
            "body",
            "body-strong",
            "small",
            "caption",
            "overline",
          ],
        },
      ],
      "max-w": [{ "max-w": ["content"] }],
      "inset-shadow": [{ "inset-shadow": ["highlight"] }],
    },
  },
})
