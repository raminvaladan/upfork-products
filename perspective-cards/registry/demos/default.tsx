// @upfork layout=full-page background=plain
import PerspectiveCards, { type PerspectiveCardItem } from "../components/perspective-cards";

// Photos from Unsplash (free to use); swap in your own: src, width and height are all a card needs.
const items: PerspectiveCardItem[] = [
  {
    "id": "studio-kit",
    "title": "Studio Kit",
    "alt": "Three ceramic vases, one dark and two ribbed, on a ledge against a burnt-orange wall crossed by window shadows",
    "description": "Lights, surfaces and props for product shots that look art-directed.",
    "href": "#studio-kit",
    "hrefLabel": "Open Studio Kit",
    "src": "/cards/studio-kit-1600.webp",
    "srcSet": "/cards/studio-kit-640.webp 640w, /cards/studio-kit-1600.webp 1600w",
    "width": 1600,
    "height": 2000,
    "blurDataURL": "data:image/jpeg;base64,/9j/2wBDAA8LDA0MCg8NDA0REA8SFyYZFxUVFy8iJBwmODE7OjcxNjU9RVhLPUFUQjU2TWlOVFteY2RjPEpsdGxgc1hhY1//2wBDARARERcUFy0ZGS1fPzY/X19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX1//wAARCAAZABQDASIAAhEBAxEB/8QAGgABAAIDAQAAAAAAAAAAAAAAAAIFAQMEBv/EACIQAAEDAwQDAQAAAAAAAAAAAAEAAgMEEVESEyExBRRCYf/EABUBAQEAAAAAAAAAAAAAAAAAAAIE/8QAGBEBAQEBAQAAAAAAAAAAAAAAAQASIRH/2gAMAwEAAhEDEQA/APHl51svG4d4UXvG3Nw4XyPxSMjDLGGnUTfrlSlaRSySEOAdcctOMqYK5TvapREVNDdoq2iqhmaCNs3W6o8mZaP1w36JJOLKsWQhgntX2WRESjf/2Q=="
  },
  {
    "id": "field-notes",
    "title": "Field Notes",
    "alt": "A blank spiral notebook and a pen lying beside a white keyboard on a white desk",
    "description": "Interview guides, research logs and the notes in between.",
    "href": "#field-notes",
    "hrefLabel": "Open Field Notes",
    "src": "/cards/field-notes-1600.webp",
    "srcSet": "/cards/field-notes-640.webp 640w, /cards/field-notes-1600.webp 1600w",
    "width": 1600,
    "height": 2000,
    "blurDataURL": "data:image/jpeg;base64,/9j/2wBDAA8LDA0MCg8NDA0REA8SFyYZFxUVFy8iJBwmODE7OjcxNjU9RVhLPUFUQjU2TWlOVFteY2RjPEpsdGxgc1hhY1//2wBDARARERcUFy0ZGS1fPzY/X19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX1//wAARCAAZABQDASIAAhEBAxEB/8QAGAAAAgMAAAAAAAAAAAAAAAAAAAIDBAb/xAAmEAABBAECBQUBAAAAAAAAAAABAAIDEQQFEiExMlFxE0NhgZLx/8QAFAEBAAAAAAAAAAAAAAAAAAAAAP/EABURAQEAAAAAAAAAAAAAAAAAAAAB/9oADAMBAAIRAxEAPwDYNo8Nt/ScsYBbgAocWW5XwO6mjcPkf1WiAQQeRQIWoTcgATaEGf1LIkw8/Byoo5JRvMcjIxZLXDt5ATzz65nWzFZDp0R9yU+pL+RwCvDqHgqcckhTtJDGh7tzgAC6qs90JUIP/9k="
  },
  {
    "id": "sequence-lab",
    "title": "Sequence Lab",
    "alt": "Layers of orange paper folding over one another in soft waves",
    "description": "Motion presets and timing curves for transitions that feel physical.",
    "href": "#sequence-lab",
    "hrefLabel": "Open Sequence Lab",
    "src": "/cards/sequence-lab-1600.webp",
    "srcSet": "/cards/sequence-lab-640.webp 640w, /cards/sequence-lab-1600.webp 1600w",
    "width": 1600,
    "height": 1600,
    "blurDataURL": "data:image/jpeg;base64,/9j/2wBDAA8LDA0MCg8NDA0REA8SFyYZFxUVFy8iJBwmODE7OjcxNjU9RVhLPUFUQjU2TWlOVFteY2RjPEpsdGxgc1hhY1//2wBDARARERcUFy0ZGS1fPzY/X19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX1//wAARCAAUABQDASIAAhEBAxEB/8QAFwABAQEBAAAAAAAAAAAAAAAAAAUEA//EACcQAAIBAwIDCQAAAAAAAAAAAAECAAMEEQUhEyIxEiNDUWFxgaGx/8QAFwEBAQEBAAAAAAAAAAAAAAAAAgMFBv/EAB0RAAIBBAMAAAAAAAAAAAAAAAABAgMREjETIlH/2gAMAwEAAhEDEQA/AKtvrNYqqGlxX6A7gmaHq3Ljv2VAfDU/pkWqaiuyW7sCNiwPMfnymN6d/TORcMPQsZj5zas2dC6MG7xVi66knLMIkHjagOtyv1EnivR8cijZbqzE8xIGfczFqNxVRiUcqFJAUdBERLYoLudLKobi3FSoF7WcbCIiTlsR/9k="
  },
  {
    "id": "live-insights",
    "title": "Live Insights",
    "alt": "A glossy black ribbon shape twisting through a dark grey space",
    "description": "Dashboards that read live data without the noise.",
    "href": "#live-insights",
    "hrefLabel": "Open Live Insights",
    "src": "/cards/live-insights-1600.webp",
    "srcSet": "/cards/live-insights-640.webp 640w, /cards/live-insights-1600.webp 1600w",
    "width": 1600,
    "height": 1067,
    "blurDataURL": "data:image/jpeg;base64,/9j/2wBDAA8LDA0MCg8NDA0REA8SFyYZFxUVFy8iJBwmODE7OjcxNjU9RVhLPUFUQjU2TWlOVFteY2RjPEpsdGxgc1hhY1//2wBDARARERcUFy0ZGS1fPzY/X19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX1//wAARCAANABQDASIAAhEBAxEB/8QAGQAAAQUAAAAAAAAAAAAAAAAAAAECAwQG/8QAHBABAAIDAQEBAAAAAAAAAAAAAQACAxEhURIi/8QAFAEBAAAAAAAAAAAAAAAAAAAAAP/EABQRAQAAAAAAAAAAAAAAAAAAAAD/2gAMAwEAAhEDEQA/AMVjr9c33ySlMZstvZzvJXFqiOk6MLfq21VfWAuQrXJYpb6qPH2EbCB//9k="
  },
  {
    "id": "signal-board",
    "title": "Signal Board",
    "alt": "A single black light bulb resting on grey paper",
    "description": "A board for the ideas worth chasing, ranked by signal.",
    "href": "#signal-board",
    "hrefLabel": "Open Signal Board",
    "src": "/cards/signal-board-1600.webp",
    "srcSet": "/cards/signal-board-640.webp 640w, /cards/signal-board-1600.webp 1600w",
    "width": 1600,
    "height": 1060,
    "blurDataURL": "data:image/jpeg;base64,/9j/2wBDAA8LDA0MCg8NDA0REA8SFyYZFxUVFy8iJBwmODE7OjcxNjU9RVhLPUFUQjU2TWlOVFteY2RjPEpsdGxgc1hhY1//2wBDARARERcUFy0ZGS1fPzY/X19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX1//wAARCAANABQDASIAAhEBAxEB/8QAFgABAQEAAAAAAAAAAAAAAAAABAAF/8QAIBAAAgICAgIDAAAAAAAAAAAAAQIDBAARIUESEyIxcf/EABUBAQEAAAAAAAAAAAAAAAAAAAIB/8QAFhEBAQEAAAAAAAAAAAAAAAAAAAER/9oADAMBAAIRAxEAPwBlaugj3ocnAG3Vt2bFZEYSQkqfIff5i4Z2CAa6wtj1pK0yRKJJB8mHeAmTYrIJTzrLDWp3M7c95ZcobH//2Q=="
  },
  {
    "id": "pattern-pack",
    "title": "Pattern Pack",
    "alt": "A curved facade of woven copper bands rising toward a pale sky",
    "description": "Seamless patterns drawn from architecture and nature.",
    "href": "#pattern-pack",
    "hrefLabel": "Open Pattern Pack",
    "src": "/cards/pattern-pack-1600.webp",
    "srcSet": "/cards/pattern-pack-640.webp 640w, /cards/pattern-pack-1600.webp 1600w",
    "width": 1600,
    "height": 2000,
    "blurDataURL": "data:image/jpeg;base64,/9j/2wBDAA8LDA0MCg8NDA0REA8SFyYZFxUVFy8iJBwmODE7OjcxNjU9RVhLPUFUQjU2TWlOVFteY2RjPEpsdGxgc1hhY1//2wBDARARERcUFy0ZGS1fPzY/X19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX1//wAARCAAZABQDASIAAhEBAxEB/8QAGAAAAwEBAAAAAAAAAAAAAAAAAAUGBwT/xAAnEAABAwIEBQUAAAAAAAAAAAABAAIDBBEFEiExEzJBcfA0QoGS0f/EABcBAAMBAAAAAAAAAAAAAAAAAAABAwL/xAAZEQEAAgMAAAAAAAAAAAAAAAAAAhEBEiH/2gAMAwEAAhEDEQA/AJ2ka2OizOBOdwFhuRqCtUi4UkEb4LGJzQWW2t0WX0ZBggO4ZICe3nmqs6CWoo4wKUiSA68N3t7Iicjp0euyFwHEqq/ox9j+IW7TpmmH1TYiWScjt1U0Na6OMWdnZ0cFEN3T7BOf5U85paPeKsYuQLB6Erf07IS2PV//2Q=="
  },
  {
    "id": "texture-set",
    "title": "Texture Set",
    "alt": "Wind-carved ripples running across pale sand",
    "description": "High-resolution grain, sand, plaster and paper scans.",
    "href": "#texture-set",
    "hrefLabel": "Open Texture Set",
    "src": "/cards/texture-set-1600.webp",
    "srcSet": "/cards/texture-set-640.webp 640w, /cards/texture-set-1600.webp 1600w",
    "width": 1600,
    "height": 1067,
    "blurDataURL": "data:image/jpeg;base64,/9j/2wBDAA8LDA0MCg8NDA0REA8SFyYZFxUVFy8iJBwmODE7OjcxNjU9RVhLPUFUQjU2TWlOVFteY2RjPEpsdGxgc1hhY1//2wBDARARERcUFy0ZGS1fPzY/X19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX1//wAARCAANABQDASIAAhEBAxEB/8QAGQAAAgMBAAAAAAAAAAAAAAAAAAECAwQF/8QAHxABAAICAgIDAAAAAAAAAAAAAQIRAEEDYRIxIlFx/8QAFgEBAQEAAAAAAAAAAAAAAAAAAAEC/8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAwDAQACEQMRAD8A7XG+onvrfZk4oxNuszQpiNVbVGk2ZdCbySlCR8gvy+/0zCmpeGLjHlgSEOkvDA//2Q=="
  },
  {
    "id": "essentials",
    "title": "Essentials",
    "alt": "Fine sand pouring from a spoon into one of two small stone pots",
    "description": "The starter set every project needs on day one.",
    "href": "#essentials",
    "hrefLabel": "Open Essentials",
    "src": "/cards/essentials-1600.webp",
    "srcSet": "/cards/essentials-640.webp 640w, /cards/essentials-1600.webp 1600w",
    "width": 1600,
    "height": 2000,
    "blurDataURL": "data:image/jpeg;base64,/9j/2wBDAA8LDA0MCg8NDA0REA8SFyYZFxUVFy8iJBwmODE7OjcxNjU9RVhLPUFUQjU2TWlOVFteY2RjPEpsdGxgc1hhY1//2wBDARARERcUFy0ZGS1fPzY/X19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX1//wAARCAAZABQDASIAAhEBAxEB/8QAGwAAAgEFAAAAAAAAAAAAAAAAAAYFAQIDBAf/xAAlEAACAgIBAwMFAAAAAAAAAAABAgMEABEFITFREmGhBhMUIkH/xAAWAQEBAQAAAAAAAAAAAAAAAAAAAQL/xAAVEQEBAAAAAAAAAAAAAAAAAAAAEf/aAAwDAQACEQMRAD8Aarck8FSWZhCVRSSDvqMQrUsHIUJZEaQWqy7/AHYuJEHueoIGNXK3FEULWLaw1pWCsrL6jJv+a8eTg3H8X+O88cKwLIjDarrY14zFVzEyMTvXxhjbH9OtaQTU3jlhPZu3xhlomeR4CO9ehs/eZVTW0JJAHt4yRq13WSUTKpVm6DuNa0BmyuVGSFX+lEAVQFAHQAaAwzGcMD//2Q=="
  },
  {
    "id": "quick-start",
    "title": "Quick Start",
    "alt": "An empty room painted bright orange with a dark open doorway",
    "description": "Step-by-step guides from a blank page to your first release.",
    "href": "#quick-start",
    "hrefLabel": "Open Quick Start",
    "src": "/cards/quick-start-1600.webp",
    "srcSet": "/cards/quick-start-640.webp 640w, /cards/quick-start-1600.webp 1600w",
    "width": 1600,
    "height": 900,
    "blurDataURL": "data:image/jpeg;base64,/9j/2wBDAA8LDA0MCg8NDA0REA8SFyYZFxUVFy8iJBwmODE7OjcxNjU9RVhLPUFUQjU2TWlOVFteY2RjPEpsdGxgc1hhY1//2wBDARARERcUFy0ZGS1fPzY/X19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX1//wAARCAALABQDASIAAhEBAxEB/8QAFwAAAwEAAAAAAAAAAAAAAAAAAAIEBf/EAB4QAAEFAAIDAAAAAAAAAAAAAAEAAgMRMQQFEhSB/8QAFwEAAwEAAAAAAAAAAAAAAAAAAAIFBv/EABkRAAMBAQEAAAAAAAAAAAAAAAABEQIDE//aAAwDAQACEQMRAD8AQOU/YSSM4UroSRIAKrdCkdNKTXmfiSydNqHnnGmzSadUNH2GULeEKAYhHmhqf//Z"
  },
  {
    "id": "form-study",
    "title": "Form Study",
    "alt": "Black, tan and brown cut-paper arches and half circles standing on a beige surface",
    "description": "Proportion and balance studies for layouts that hold together.",
    "href": "#form-study",
    "hrefLabel": "Open Form Study",
    "src": "/cards/form-study-1600.webp",
    "srcSet": "/cards/form-study-640.webp 640w, /cards/form-study-1600.webp 1600w",
    "width": 1600,
    "height": 2000,
    "blurDataURL": "data:image/jpeg;base64,/9j/2wBDAA8LDA0MCg8NDA0REA8SFyYZFxUVFy8iJBwmODE7OjcxNjU9RVhLPUFUQjU2TWlOVFteY2RjPEpsdGxgc1hhY1//2wBDARARERcUFy0ZGS1fPzY/X19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX1//wAARCAAZABQDASIAAhEBAxEB/8QAGQAAAgMBAAAAAAAAAAAAAAAAAAQCAwUG/8QAJBAAAgEDAwMFAAAAAAAAAAAAAQIAAwQRBRIhMTJBE1FicXL/xAAXAQADAQAAAAAAAAAAAAAAAAAAAQMC/8QAGxEAAQUBAQAAAAAAAAAAAAAAAAEDESFBAhP/2gAMAwEAAhEDEQA/AH61zRtlVq9QIGYKCfJMZVgfuZGr6c+o2yIlRVZG3DdnHSX6Yt1TtES8A9RDtyDnI8GQmi+j5MJWTzCEhBFt1NttUFD8gYhrAuKVKhVpBwA2Qyg+06xeySHbH5zplHIw53T2e+tFrKoz0bnHIhN237G/RhGjdAvdn//Z"
  }
];

export default function PerspectiveCardsDemo() {
  return (
    <PerspectiveCards
      items={items}
      headingAs="h1"
      eyebrow="The library · 120+ resources"
      headline={
        <>
          Everything you need,
          <br />
          <span style={{ color: "var(--pc-muted)" }}>in one place.</span>
        </>
      }
      subheadline="A growing library of tools, guides and resources to help you build better, move faster and create with confidence."
      cta={{ label: "Browse the library", href: "#", secondary: { label: "How it works", href: "#" } }}
      theme="auto"
    />
  );
}
