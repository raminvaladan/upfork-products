// Plain logic, no browser: the order of the wall and the Shopify mapping.
//   node --experimental-strip-types --test scripts/qa/unit.test.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { generator, hasSize, shuffle, sorted, visibleShoes } from "../../src/components/shoe-wall/engine/order.ts";
import { fromShopifyProducts } from "../../src/components/shoe-wall/fromShopifyProducts.ts";

const shoe = (id, over = {}) => ({
  id,
  slug: id,
  href: `/${id}`,
  name: id,
  category: "Running",
  price: 100,
  currency: "USD",
  photo: { src: `/${id}.webp`, width: 100, height: 50, baseline: 0.9, contact: [0.2, 0.8], alt: id },
  sizes: [{ eu: "42", stock: 1 }],
  ...over,
});

const wall = Array.from({ length: 18 }, (_, i) =>
  shoe(`s${i}`, { category: ["Running", "Court", "Trail", "Training"][i % 4], price: 90 + i * 3, hue: i * 20, lightness: (i % 9) / 9 }),
);

test("a shuffle leaves no shoe where it was, and loses none", () => {
  for (let seed = 1; seed < 40; seed++) {
    const next = shuffle(wall, generator(seed));
    assert.equal(next.length, wall.length);
    assert.equal(new Set(next).size, wall.length);
    next.forEach((id, i) => assert.notEqual(id, wall[i].id, `seed ${seed}, place ${i}`));
  }
});

test("the same seed gives the same shuffle", () => {
  assert.deepEqual(shuffle(wall, generator(7)), shuffle(wall, generator(7)));
});

test("a shuffle avoids two of one category side by side where it can", () => {
  const category = new Map(wall.map((s) => [s.id, s.category]));
  let touching = 0;
  for (let seed = 1; seed < 40; seed++) {
    const next = shuffle(wall, generator(seed));
    for (let i = 1; i < next.length; i++) if (category.get(next[i]) === category.get(next[i - 1])) touching++;
  }
  assert.ok(touching / 39 < 1, `about ${(touching / 39).toFixed(1)} touching pairs per shuffle`);
});

test("one and two shoes shuffle without an error", () => {
  assert.equal(shuffle([wall[0]], generator(1)).length, 1);
  assert.equal(shuffle(wall.slice(0, 2), generator(1))[0], wall[1].id);
});

test("sorting by price goes both ways, colour keeps every shoe", () => {
  const up = sorted(wall, "price-asc").map((s) => s.price);
  assert.deepEqual(up, [...up].sort((a, b) => a - b));
  const down = sorted(wall, "price-desc").map((s) => s.price);
  assert.deepEqual(down, [...down].sort((a, b) => b - a));
  assert.equal(new Set(sorted(wall, "colour").map((s) => s.id)).size, wall.length);
});

test("your size only keeps shoes with that size in stock", () => {
  const list = [shoe("a", { sizes: [{ eu: "42", stock: 0 }] }), shoe("b", { sizes: [{ eu: "42", stock: 2 }] }), shoe("c", { sizes: [{ eu: "43", stock: 2 }] })];
  assert.equal(hasSize(list[0], "42"), false);
  assert.deepEqual(
    visibleShoes(list, { sort: "featured", category: null, size: "42", shuffled: null }).map((s) => s.id),
    ["b"],
  );
});

const product = {
  id: "gid://shopify/Product/1",
  handle: "plain-runner",
  title: "Plain Runner",
  description: "A plain runner.",
  productType: "Running",
  tags: ["New", "road"],
  createdAt: "2026-10-01T00:00:00Z",
  priceRange: { minVariantPrice: { amount: "120.00", currencyCode: "EUR" } },
  compareAtPriceRange: { minVariantPrice: { amount: "150.00", currencyCode: "EUR" } },
  images: { nodes: [{ url: "https://cdn.example.com/a.png", width: 2000, height: 1200, altText: "Side view" }] },
  variants: {
    edges: [
      { node: { id: "v1", quantityAvailable: 3, selectedOptions: [{ name: "Color", value: "Red" }, { name: "Size", value: "42" }] } },
      { node: { id: "v2", availableForSale: false, selectedOptions: [{ name: "size", value: "43" }] } },
      { node: { id: "v3", availableForSale: true, selectedOptions: [{ name: "Size", value: "44" }] } },
      { node: { id: "v4", quantityAvailable: 5, selectedOptions: [{ name: "Color", value: "Blue" }] } },
    ],
  },
};

test("fromShopifyProducts maps a Storefront product to a shoe", () => {
  const [mapped] = fromShopifyProducts([product]);
  assert.equal(mapped.slug, "plain-runner");
  assert.equal(mapped.href, "/products/plain-runner");
  assert.equal(mapped.category, "Running");
  assert.equal(mapped.price, 120);
  assert.equal(mapped.compareAtPrice, 150);
  assert.equal(mapped.currency, "EUR");
  assert.equal(mapped.isNew, true);
  assert.equal(mapped.photo.src, "https://cdn.example.com/a.png");
  assert.equal(mapped.photo.alt, "Side view");
  assert.deepEqual(mapped.sizes, [
    { eu: "42", stock: 3, variantId: "v1" },
    { eu: "43", stock: 0, variantId: "v2" },
    { eu: "44", stock: 1, variantId: "v3" },
  ]);
});

test("fromShopifyProducts takes the option name, a photo's measures, and no compare price", () => {
  const [mapped] = fromShopifyProducts(
    [{ ...product, compareAtPriceRange: null, variants: { nodes: [{ id: "v9", quantityAvailable: 2, selectedOptions: [{ name: "EU size", value: "41" }] }] } }],
    { sizeOption: "EU size", photo: () => ({ baseline: 0.92, contact: [0.3, 0.8] }), href: (p) => `/shop/${p.handle}` },
  );
  assert.deepEqual(mapped.sizes, [{ eu: "41", stock: 2, variantId: "v9" }]);
  assert.equal(mapped.photo.baseline, 0.92);
  assert.equal(mapped.compareAtPrice, undefined);
  assert.equal(mapped.href, "/shop/plain-runner");
});

test("fromShopifyProducts survives an empty product", () => {
  const [mapped] = fromShopifyProducts([{ id: "1", handle: "x", title: "X" }]);
  assert.deepEqual(mapped.sizes, []);
  assert.equal(mapped.price, 0);
  assert.equal(mapped.photo.src, "");
});
