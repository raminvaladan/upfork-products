import type { Colourway, GalleryShot, Garment, Size } from './types';

/**
 * Products from Shopify's Storefront API, as its GraphQL answers them, turned into garments.
 *
 * A plain mapper: it makes no network calls and keeps no state. The garments it makes are
 * front-only (Shopify has no side photo), so each turns with the front-only turn (§6.2). For the
 * rail, product photos must be cut out on transparency (a PNG or WebP with no background): a photo
 * on white hangs as a white card. See README "Photos".
 *
 * Colourways come from the colour option ("Color" or "Colour"), sizes from the size option, in the
 * variants' own order. A variant's stock is `quantityAvailable` when the API gives it (it needs the
 * `unauthenticated_read_product_inventory` scope), else 9 when `availableForSale` and 0 when not.
 */

export type ShopifyMoney = { amount: string; currencyCode: string };
export type ShopifyImage = { url: string; width?: number | null; height?: number | null; altText?: string | null };
export type ShopifyVariant = {
  id: string;
  title?: string;
  availableForSale?: boolean;
  quantityAvailable?: number | null;
  price: ShopifyMoney;
  compareAtPrice?: ShopifyMoney | null;
  selectedOptions: { name: string; value: string }[];
  image?: ShopifyImage | null;
};
type Connection<T> = { nodes?: T[]; edges?: { node: T }[] } | T[];
export type ShopifyProduct = {
  id: string;
  title: string;
  productType?: string | null;
  description?: string | null;
  featuredImage?: ShopifyImage | null;
  images?: Connection<ShopifyImage>;
  variants?: Connection<ShopifyVariant>;
  options?: { name: string; optionValues?: { name: string; swatch?: { color?: string | null } | null }[] }[];
};

export type FromShopifyOptions = {
  /** Where each picture's hanger meets its hook, 0..1. Default: the top centre, [0.5, 0.02]. */
  hook?: [number, number];
  /** Hanger to hem in cm, so pieces hang at their real lengths. Without it each hangs one length. */
  lengthOf?: (product: ShopifyProduct) => number | undefined;
  /** What each extra picture shows. Default: the first is the front, the others are worn. */
  kindOf?: (image: ShopifyImage, index: number) => GalleryShot['kind'];
  /** The option names to read. Defaults: /colou?r/i and /size/i. */
  colourOption?: RegExp;
  sizeOption?: RegExp;
};

const list = <T,>(c?: Connection<T>): T[] => (!c ? [] : Array.isArray(c) ? c : c.nodes ?? c.edges?.map((e) => e.node) ?? []);
const money = (m?: ShopifyMoney | null) => (m ? Number.parseFloat(m.amount) : Number.NaN);

function photo(img: ShopifyImage, hook: [number, number]) {
  const width = img.width ?? 600;
  const height = img.height ?? 800;
  return { source: { uri: img.url, width, height }, width, height, hook };
}

export function fromShopifyProducts(products: ShopifyProduct[], options: FromShopifyOptions = {}): Garment[] {
  const hook = options.hook ?? [0.5, 0.02];
  const isColour = options.colourOption ?? /colou?r/i;
  const isSize = options.sizeOption ?? /size/i;
  const out: Garment[] = [];
  for (const p of products) {
    const variants = list(p.variants);
    const images = list(p.images);
    const first = p.featuredImage ?? images[0] ?? variants.find((v) => v.image)?.image;
    if (!first || variants.length === 0) continue;
    const swatches = new Map<string, string>();
    for (const o of p.options ?? []) if (isColour.test(o.name)) for (const v of o.optionValues ?? []) if (v.swatch?.color) swatches.set(v.name, v.swatch.color);
    // One colourway per colour value, in the order the variants give them.
    const byColour = new Map<string, ShopifyVariant[]>();
    for (const v of variants) {
      const colour = v.selectedOptions.find((o) => isColour.test(o.name))?.value ?? 'Default';
      byColour.set(colour, [...(byColour.get(colour) ?? []), v]);
    }
    const colourways: Colourway[] = [...byColour.entries()].map(([name, vs]) => {
      const front = vs.find((v) => v.image)?.image ?? first;
      const rest = images.filter((img) => img.url !== front.url);
      const gallery: GalleryShot[] = [front, ...rest].map((img, i) => ({
        kind: i === 0 ? 'front' : options.kindOf?.(img, i) ?? 'worn',
        source: { uri: img.url, width: img.width ?? undefined, height: img.height ?? undefined },
        width: img.width ?? 600,
        height: img.height ?? 800,
        alt: img.altText ?? `${p.title}, ${name}`,
      }));
      const sizes: Size[] = vs.map((v) => ({
        label: v.selectedOptions.find((o) => isSize.test(o.name))?.value ?? v.title ?? 'One size',
        stock: v.quantityAvailable ?? (v.availableForSale ? 9 : 0),
        variantId: v.id,
      }));
      return { name, swatch: swatches.get(name) ?? '#9A948C', front: photo(front, hook), gallery, sizes };
    });
    const prices = variants.map((v) => money(v.price)).filter((n) => Number.isFinite(n));
    const price = Math.min(...prices);
    const was = Math.max(...variants.map((v) => money(v.compareAtPrice)).filter((n) => Number.isFinite(n)), 0);
    out.push({
      id: p.id,
      name: p.title,
      kind: p.productType || 'Garment',
      price,
      compareAtPrice: was > price ? was : undefined,
      currency: variants[0].price.currencyCode,
      length: options.lengthOf?.(p),
      colourways,
      description: p.description ?? undefined,
    });
  }
  return out;
}
