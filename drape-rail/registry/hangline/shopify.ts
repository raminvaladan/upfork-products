// A plain mapper from a Shopify Storefront API response to Hangline's garments. It makes no network calls.
//
// Be honest with yourself before using it: the rail needs straight-on hanger photographs, cut out, with a
// hook point and two shadow masks. Most shops do not have those; run your photographs through
// scripts/photos (shipped with this component) and hand the results in through `photo`.

import type { Colourway, Garment, GalleryImage, HangerPhoto, Size } from "./types";

type Money = { amount: string; currencyCode: string };
type Variant = {
  id: string;
  quantityAvailable?: number | null;
  availableForSale?: boolean;
  price: Money;
  compareAtPrice?: Money | null;
  selectedOptions: { name: string; value: string }[];
};
type Image = { url: string; width?: number | null; height?: number | null; altText?: string | null };
export type ShopifyProduct = {
  id: string;
  handle: string;
  title: string;
  description?: string;
  variants: { edges: { node: Variant }[] } | { nodes: Variant[] };
  images?: { edges: { node: Image }[] } | { nodes: Image[] };
};

export type FromShopifyOptions = {
  /** The option that holds the size ("Size" if left out) and the one that holds the colour ("Color"). */
  sizeOption?: string;
  colourOption?: string;
  href?: (handle: string) => string;
  /** The hanger photograph for a product in a colour, prepared by scripts/photos. */
  photo: (product: ShopifyProduct, colour: string) => HangerPhoto;
  /** A swatch colour for a colour name. */
  swatch?: (colour: string) => string;
  /** Gallery pictures (worn, back, up close) for a product in a colour; the product's own images if left out. */
  gallery?: (product: ShopifyProduct, colour: string) => GalleryImage[];
};

const list = <T,>(c: { edges: { node: T }[] } | { nodes: T[] } | undefined): T[] => (!c ? [] : "nodes" in c ? c.nodes : c.edges.map((e) => e.node));

export function fromShopifyProducts(products: ShopifyProduct[], options: FromShopifyOptions): Garment[] {
  const sizeName = (options.sizeOption ?? "Size").toLowerCase();
  const colourName = (options.colourOption ?? "Color").toLowerCase();
  return products.map((p) => {
    const variants = list(p.variants);
    const colours = new Map<string, Size[]>();
    for (const v of variants) {
      const colour = v.selectedOptions.find((o) => o.name.toLowerCase() === colourName)?.value ?? "Default";
      const size = v.selectedOptions.find((o) => o.name.toLowerCase() === sizeName)?.value ?? "One size";
      const stock = Math.max(0, v.quantityAvailable ?? (v.availableForSale === false ? 0 : 1));
      if (!colours.has(colour)) colours.set(colour, []);
      colours.get(colour)!.push({ label: size, stock, variantId: v.id });
    }
    const images = list(p.images);
    const colourways: Colourway[] = [...colours.entries()].map(([name, sizes]) => ({
      name,
      swatch: options.swatch ? options.swatch(name) : "#cccccc",
      photo: options.photo(p, name),
      sizes,
      gallery: options.gallery
        ? options.gallery(p, name)
        : images.slice(1, 4).map((im, i) => ({ kind: (["worn", "back", "detail"] as const)[i], src: im.url, width: im.width ?? 1200, height: im.height ?? 1500, alt: im.altText ?? `${p.title}, ${name}` })),
    }));
    const first = variants[0];
    return {
      id: p.id,
      slug: p.handle,
      href: options.href ? options.href(p.handle) : `/products/${p.handle}`,
      name: p.title,
      description: p.description,
      price: first ? Number(first.price.amount) : 0,
      compareAtPrice: first?.compareAtPrice ? Number(first.compareAtPrice.amount) : undefined,
      currency: first?.price.currencyCode ?? "USD",
      colourways,
    };
  });
}
