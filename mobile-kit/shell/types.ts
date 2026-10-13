import type { ComponentType } from 'react';

export type Scheme = 'light' | 'dark';
export type ThemeChoice = 'auto' | Scheme;

/** What every demo screen gets: the theme to draw in, already resolved. */
export type DemoProps = { scheme: Scheme };

export type DemoEntry = {
  /** `<product>/<demo>`, as in `?demo=` */
  id: string;
  product: string;
  productTitle: string;
  demo: string;
  title: string;
  /** The product imports Skia, so CanvasKit must be loaded first on the web. */
  skia: boolean;
  load: () => Promise<{ default: ComponentType<DemoProps> }>;
};

export type Route = { demo: string | null; theme: ThemeChoice; chrome: boolean };
