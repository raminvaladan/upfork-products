// Written by scripts/themes.mjs: the Theme Customizer's presets (names and swatch colours, light and dark).
export const PRESETS = [
  {
    "id": "aurora",
    "name": "Aurora",
    "swatch": {
      "light": [
        "#FAFAFC",
        "#5B47F5",
        "#4F8CFF",
        "#22D3EE"
      ],
      "dark": [
        "#0B0B10",
        "#8B7BFF",
        "#4F8CFF",
        "#22D3EE"
      ]
    }
  },
  {
    "id": "terracotta",
    "name": "Terracotta",
    "swatch": {
      "light": [
        "#FAF8F1",
        "#B4501E",
        "#E8A23C",
        "#F2C66D"
      ],
      "dark": [
        "#191613",
        "#E88A5C",
        "#E8A23C",
        "#F2C66D"
      ]
    }
  },
  {
    "id": "caffeine",
    "name": "Caffeine",
    "swatch": {
      "light": [
        "#FBF8F5",
        "#6F4E37",
        "#C08552",
        "#E4B98C"
      ],
      "dark": [
        "#141110",
        "#D7A97A",
        "#C08552",
        "#E4B98C"
      ]
    }
  },
  {
    "id": "corporate",
    "name": "Corporate",
    "swatch": {
      "light": [
        "#F8FAFC",
        "#1D4ED8",
        "#3B82F6",
        "#06B6D4"
      ],
      "dark": [
        "#0B1120",
        "#60A5FA",
        "#3B82F6",
        "#22D3EE"
      ]
    }
  },
  {
    "id": "material",
    "name": "Material",
    "swatch": {
      "light": [
        "#FEF7FF",
        "#6750A4",
        "#9A82DB",
        "#D0BCFF"
      ],
      "dark": [
        "#141218",
        "#D0BCFF",
        "#9A82DB",
        "#D0BCFF"
      ]
    }
  },
  {
    "id": "modern-minimal",
    "name": "Modern Minimal",
    "swatch": {
      "light": [
        "#FFFFFF",
        "#18181B",
        "#71717A",
        "#A1A1AA"
      ],
      "dark": [
        "#09090B",
        "#FAFAFA",
        "#D4D4D8",
        "#FAFAFA"
      ]
    }
  },
  {
    "id": "nature",
    "name": "Nature",
    "swatch": {
      "light": [
        "#F7F9F4",
        "#2F6B3B",
        "#6BA36B",
        "#C3D96A"
      ],
      "dark": [
        "#0E1410",
        "#7CC48A",
        "#6BA36B",
        "#C3D96A"
      ]
    }
  },
  {
    "id": "pastel-dreams",
    "name": "Pastel Dreams",
    "swatch": {
      "light": [
        "#FDFBFF",
        "#7444C4",
        "#C4B5FD",
        "#93C5FD"
      ],
      "dark": [
        "#17141F",
        "#C4B5FD",
        "#C4B5FD",
        "#93C5FD"
      ]
    }
  },
  {
    "id": "clay",
    "name": "Clay",
    "swatch": {
      "light": [
        "#F5F4EF",
        "#A9502F",
        "#D98C5F",
        "#E9B98F"
      ],
      "dark": [
        "#1C1B19",
        "#E0896A",
        "#D98C5F",
        "#E9B98F"
      ]
    }
  },
  {
    "id": "lagoon",
    "name": "Lagoon",
    "swatch": {
      "light": [
        "#F6FAFA",
        "#0F766E",
        "#14B8A6",
        "#5EEAD4"
      ],
      "dark": [
        "#0A1416",
        "#2DD4BF",
        "#14B8A6",
        "#5EEAD4"
      ]
    }
  },
  {
    "id": "aubergine",
    "name": "Aubergine",
    "swatch": {
      "light": [
        "#FAF8FB",
        "#611F69",
        "#9C4F96",
        "#E8A0BF"
      ],
      "dark": [
        "#161218",
        "#D7A6DC",
        "#B86BB0",
        "#E8A0BF"
      ]
    }
  },
  {
    "id": "comic",
    "name": "Comic",
    "swatch": {
      "light": [
        "#FFFCF5",
        "#C8102E",
        "#F59E0B",
        "#FACC15"
      ],
      "dark": [
        "#121212",
        "#FF5A6E",
        "#F59E0B",
        "#FACC15"
      ]
    }
  },
  {
    "id": "meadow",
    "name": "Meadow",
    "swatch": {
      "light": [
        "#F7F8F0",
        "#2B6A88",
        "#9CC9E6",
        "#F2D480"
      ],
      "dark": [
        "#11160F",
        "#8EC5E0",
        "#8EC5E0",
        "#E8C870"
      ]
    }
  }
] as const

export type PresetId = (typeof PRESETS)[number]["id"]
