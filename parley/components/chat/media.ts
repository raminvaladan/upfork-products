// Written by scripts/make-media.mjs: the demo's image attachments with their sizes and blur placeholders.
// Run `npm run media` to draw and fetch them again.

export interface MediaImage {
  src: string
  width: number
  height: number
  blurDataURL?: string
}

export const MEDIA = {
  moodboard: {
    src: "/images/chat/brand-moodboard.webp",
    width: 1200,
    height: 630,
    blurDataURL:
      "data:image/webp;base64,UklGRlwAAABXRUJQVlA4IFAAAACQAQCdASoQAAgAAsBMJaQAAlvtq8AA/vG3UxCjzhY12PqZ+G/8p9B1MtjZ7eicGY3nkjVzoPia18cmlaCzIM2hnxyPkLtvoSQKXAPLBUAAAA==",
  },
  boothA: {
    src: "/images/chat/expo-booth-option-1.webp",
    width: 1600,
    height: 1067,
    blurDataURL:
      "data:image/webp;base64,UklGRmIAAABXRUJQVlA4IFYAAADwAQCdASoQAAsAAsBMJaQAAujc8rifgAAA/vKQWmO9bB1CHpETrRkQ5XIP4pX53/KThrBbGN+I2BhKRyZx1gyjcFnlo6QpPjZgPA2os0JmWV0ZfQAAAA==",
  },
  boothB: {
    src: "/images/chat/expo-booth-option-2.webp",
    width: 1600,
    height: 1067,
    blurDataURL:
      "data:image/webp;base64,UklGRmIAAABXRUJQVlA4IFYAAACwAQCdASoQAAsAAsBMJaQAAuQd/Z2AAP7ykFpjvWwdQh6QAXfym1ZPgaZ9D56U40uZkXzBUgP5ZZONGsMu/aGQ/UpQDurtYz0ZhFMs9G2cbxeN9eWAAA==",
  },
  chatLight: {
    src: "/images/chat/chat-module-light.webp",
    width: 1600,
    height: 1000,
    blurDataURL:
      "data:image/webp;base64,UklGRjQAAABXRUJQVlA4ICgAAAAwAQCdASoQAAoAAsBMJaQAA3AA/vaHt6F0GrbMrWCvvZ68UW4hUAAA",
  },
  chatDark: {
    src: "/images/chat/chat-module-dark.webp",
    width: 1600,
    height: 1000,
    blurDataURL:
      "data:image/webp;base64,UklGRjgAAABXRUJQVlA4ICwAAADwAQCdASoQAAoAAsBMJaQAAxf9ea8vcAAA/vhtFyV4g69HVZ64aaB6O14AAA==",
  },
  emptyStates: {
    src: "/images/chat/empty-state-icons.webp",
    width: 1600,
    height: 1000,
    blurDataURL:
      "data:image/webp;base64,UklGRiQAAABXRUJQVlA4IBgAAAAwAQCdASoQAAoAAsBMJaQAA3AA/vccAAA=",
  },
  rolloutDashboard: {
    src: "/images/chat/rollout-dashboard.webp",
    width: 1600,
    height: 1000,
    blurDataURL:
      "data:image/webp;base64,UklGRjAAAABXRUJQVlA4ICQAAAAwAQCdASoQAAoAAsBMJaQAA3AA/vZHPwqOKzvEiOppBbFgAAA=",
  },
  whiteboard: {
    src: "/images/chat/prospect-whiteboard.webp",
    width: 1600,
    height: 1067,
    blurDataURL:
      "data:image/webp;base64,UklGRmwAAABXRUJQVlA4IGAAAADQAQCdASoQAAsAAsBMJbACdAEfbftnQAD+67Rj0Wp+B9h50d+cubF32v+bmLbluD+dmV2iDMG25u5u3xjAEpRWMEtdZop7v4wTjvyuCnEArj4Jda6Z8c/1W7IggFrAAAA=",
  },
  customerOffice: {
    src: "/images/chat/customer-story-hero.webp",
    width: 1600,
    height: 1067,
    blurDataURL:
      "data:image/webp;base64,UklGRm4AAABXRUJQVlA4IGIAAABQAgCdASoQAAsAAsBMJYwCdAYtVnzpiygZ+QAA/tKvL9AXdvBXrT2VgSBa/DZYx3DN4dUxrY4EaxdITvYLjlikd5QDt4JcKfIFXaVydZkPKRDLn6wEkJ64iQe5P7S9jIAAAA==",
  },
  onboarding: {
    src: "/images/chat/onboarding-flow.webp",
    width: 1600,
    height: 1000,
    blurDataURL:
      "data:image/webp;base64,UklGRkwAAABXRUJQVlA4IEAAAAAQAgCdASoQAAoAAsBMJaQAD5Jxdt80sNoAAP75eCJEQCpD1gF7fL5du4EPlYQCOfB89MmvyPyyXn32SupYsAAA",
  },
} satisfies Record<string, MediaImage>
