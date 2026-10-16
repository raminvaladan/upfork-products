// Written by scripts/fetch-media.mjs: the image-generation results (1600 w + 640 w WebP, blurred placeholders).
import type { ImageResult } from "@/lib/chat/types"

export type GenerationTheme = "workspace" | "product" | "mountain" | "city"

export const GENERATIONS: (ImageResult & { theme: GenerationTheme; prompt: string })[] = [
  {
    "id": "workspace-1",
    "theme": "workspace",
    "prompt": "Cozy home office with warm lighting",
    "alt": "Wooden writing desk with a green desk lamp, a model sailing ship and a vintage chair, low warm sun striping through wooden blinds",
    "src": "/images/generations/workspace-1.webp",
    "thumb": "/images/generations/workspace-1-640.webp",
    "blur": "data:image/webp;base64,UklGRnIAAABXRUJQVlA4IGYAAAAQAgCdASoQAAwAAsBMJZgCdAEP+ddeoX8AAPyP9R0TY7393arqgpfptQjbvP2v6Ufx6RuPGORdhliYZxLs8F9I1Moog8ffwARJ851FyiZ62jBFZbP5SFw6Zqq7ESGdRRcZ5ooCAAA=",
    "width": 1600,
    "height": 1200,
    "credit": "Annie Spratt on Unsplash"
  },
  {
    "id": "workspace-2",
    "theme": "workspace",
    "prompt": "Cozy home office with warm lighting",
    "alt": "Dim, cosy room at dusk: a desk under a glowing lamp, string lights, houseplants and bookshelves, shot on film",
    "src": "/images/generations/workspace-2.webp",
    "thumb": "/images/generations/workspace-2-640.webp",
    "blur": "data:image/webp;base64,UklGRmQAAABXRUJQVlA4IFgAAAAwAgCdASoQAAwAAsBMJagCdAEPhEPdvG3IQAD+8aMG1EzL4y81DKJlBjSuQXEcIUUEqVZ54+4X0ywdnwWbKrVic9OZV0IrQJ9XYQfXotFIrkVTmNboAAAA",
    "width": 1600,
    "height": 1200,
    "credit": "Dina Badamshina on Unsplash"
  },
  {
    "id": "workspace-3",
    "theme": "workspace",
    "prompt": "Cozy home office with warm lighting",
    "alt": "Glowing yellow mushroom lamp beside a potted succulent on a wooden desk against a dark background",
    "src": "/images/generations/workspace-3.webp",
    "thumb": "/images/generations/workspace-3-640.webp",
    "blur": "data:image/webp;base64,UklGRoYAAABXRUJQVlA4IHoAAACwAgCdASoQAAwAAsBMJbACdEf/7oACbuZOTFL4XYAA/vtr0h2yrZRGnj5XXsr3kNW758mbC2aCmtPFPhQUH8++/jlm2m/nSJtc9X5uOc4Mj+zaD9m+L7VpZODbMRPv7DPNWLB+91RjcMbYaAa+Id94kn/eBxrnE0AAAA==",
    "width": 1600,
    "height": 1200,
    "credit": "Nathan Bailly on Unsplash"
  },
  {
    "id": "workspace-4",
    "theme": "workspace",
    "prompt": "Cozy home office with warm lighting",
    "alt": "Vintage desk lamp casting warm light by a window full of green leaves, with a small bud vase on the desk",
    "src": "/images/generations/workspace-4.webp",
    "thumb": "/images/generations/workspace-4-640.webp",
    "blur": "data:image/webp;base64,UklGRmIAAABXRUJQVlA4IFYAAABwAgCdASoQAAwAAsBMJYgCdB2gDnKUtEKE64EAAP7dPqS4J6yqjIJV4+ZaKWGx+4EtedJlR/QEh/HQcZCT+3Ffdx0rdti+0ndmV5sUPKrbE/a3PJgAAA==",
    "width": 1600,
    "height": 1200,
    "credit": "Phước Sang on Unsplash"
  },
  {
    "id": "product-1",
    "theme": "product",
    "prompt": "Minimal product shot of a ceramic mug on a pastel background",
    "alt": "Sage-green ribbed ceramic mug on a pale grey-blue studio surface with a soft shadow",
    "src": "/images/generations/product-1.webp",
    "thumb": "/images/generations/product-1-640.webp",
    "blur": "data:image/webp;base64,UklGRkQAAABXRUJQVlA4IDgAAAAQAgCdASoQAAwAAsBMJZQC7AEfSlkK0kAAAP7nhohq9ghFcpBok7dG57K9/tKTTBLrt9oyxlQAAA==",
    "width": 1600,
    "height": 1200,
    "credit": "John Vid on Unsplash"
  },
  {
    "id": "product-2",
    "theme": "product",
    "prompt": "Minimal product shot of a ceramic mug on a pastel background",
    "alt": "Top-down shot of a white ceramic cup of pink latte on a saucer with roses and a chrysanthemum on a blush-pink background",
    "src": "/images/generations/product-2.webp",
    "thumb": "/images/generations/product-2-640.webp",
    "blur": "data:image/webp;base64,UklGRj4AAABXRUJQVlA4IDIAAABQAQCdASoQAAwAAsBMJQBOgCgAAP7vuDg+8g+ELTpvJFlJK/AsdPEKvW1YedjrV+AAAA==",
    "width": 1600,
    "height": 1200,
    "credit": "Liana Mikah on Unsplash"
  },
  {
    "id": "mountain-1",
    "theme": "mountain",
    "prompt": "Mountain sunrise over a misty valley",
    "alt": "Snow-dusted mountain range under a golden sunrise sky, rising above a sea of low cloud and mist",
    "src": "/images/generations/mountain-1.webp",
    "thumb": "/images/generations/mountain-1-640.webp",
    "blur": "data:image/webp;base64,UklGRmYAAABXRUJQVlA4IFoAAADwAQCdASoQAAwAAsBMJZgCdAEQTNR9GQAA/maEwsiO/GyZAohF0TPJx0h78UbIv/orkUNlWrlBYM/Y5WpTADKGPP1YOKUUOHRv19nV4TZmFwdYpZO3a5t8vAA=",
    "width": 1600,
    "height": 1200,
    "credit": "Radomir Moysia on Unsplash"
  },
  {
    "id": "mountain-2",
    "theme": "mountain",
    "prompt": "Mountain sunrise over a misty valley",
    "alt": "Layered forested hills at sunrise with pink-gold mist drifting through the valleys",
    "src": "/images/generations/mountain-2.webp",
    "thumb": "/images/generations/mountain-2-640.webp",
    "blur": "data:image/webp;base64,UklGRlQAAABXRUJQVlA4IEgAAADwAQCdASoQAAwAAsBMJQBOgCGwNkkr+XAAzelOoXyP3ykpH7XaO+SWlhAk57l/nH06Nb4QZECumn+e0ee5fYGj7SFrNFeHAAA=",
    "width": 1600,
    "height": 1200,
    "credit": "志远 杨 on Unsplash"
  },
  {
    "id": "mountain-3",
    "theme": "mountain",
    "prompt": "Mountain sunrise over a misty valley",
    "alt": "Low sun breaking over mountains, golden haze and fog filling a river valley below autumn-coloured slopes",
    "src": "/images/generations/mountain-3.webp",
    "thumb": "/images/generations/mountain-3-640.webp",
    "blur": "data:image/webp;base64,UklGRlwAAABXRUJQVlA4IFAAAAAQAgCdASoQAAwAAsBMJZgCdAD0OnTyOpsAAP7ofRMpraNBej2aumEJ5FMKwI17M+ZFeaBbb4E+Wxth5D+0tuoI3ahvsLrJvt+T6jQGqgAAAA==",
    "width": 1600,
    "height": 1200,
    "credit": "Erik Fabian on Unsplash"
  },
  {
    "id": "city-1",
    "theme": "city",
    "prompt": "Futuristic city skyline at night with neon light",
    "alt": "Upward view into a dense futuristic megacity in fog, towers glowing magenta, orange and teal",
    "src": "/images/generations/city-1.webp",
    "thumb": "/images/generations/city-1-640.webp",
    "blur": "data:image/webp;base64,UklGRmQAAABXRUJQVlA4IFgAAADwAQCdASoQAAwAAsBMJbACdAEOPEkvswAA/vLp/+4IC1QdmrfHhQMEBn5odaRsdwjGqNbPXCK8OoTQDM6TG9S4ZCACDLlGByoxN0N5EjGhrCOuo+OSEoAA",
    "width": 1600,
    "height": 1200,
    "credit": "Nat on Unsplash"
  },
  {
    "id": "city-2",
    "theme": "city",
    "prompt": "Futuristic city skyline at night with neon light",
    "alt": "Low-angle night view between high-tech glass and steel towers lit in blue and red against a hazy violet sky",
    "src": "/images/generations/city-2.webp",
    "thumb": "/images/generations/city-2-640.webp",
    "blur": "data:image/webp;base64,UklGRk4AAABXRUJQVlA4IEIAAAAQAgCdASoQAAwAAsBMJYwCdAEPDi7iw9AAAP74VPcA1qJOTOb6Ns3cKu+JzBc53yvWEAGD+njk8uzIu/iw3gFwAAA=",
    "width": 1600,
    "height": 1200,
    "credit": "Andrea De Santis on Unsplash"
  },
  {
    "id": "city-3",
    "theme": "city",
    "prompt": "Futuristic city skyline at night with neon light",
    "alt": "Dark glass tower outlined in blue light with a single red neon stripe under a starry night sky",
    "src": "/images/generations/city-3.webp",
    "thumb": "/images/generations/city-3-640.webp",
    "blur": "data:image/webp;base64,UklGRkYAAABXRUJQVlA4IDoAAADQAQCdASoQAAwAAsBMJbACdAEPCweerAD++RWPtyPFzzfq/88PuG2fsbo6Di2BSx1Ic8PSKMyQAAAA",
    "width": 1600,
    "height": 1200,
    "credit": "Oskar Kadaksoo on Unsplash"
  }
]
