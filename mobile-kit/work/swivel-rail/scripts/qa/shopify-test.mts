// fromShopifyProducts on a product shaped as the Storefront API answers it. Run with
// node --experimental-strip-types scripts/qa/shopify-test.mts
import { fromShopifyProducts } from '../../../../products/swivel-rail/components/turnrail/shopify.ts';
const product = {
  id: 'gid://shopify/Product/1', title: 'Harl wool overshirt', productType: 'Overshirt', description: 'Brushed wool, two chest pockets.',
  featuredImage: { url: 'https://cdn.example/harl-front.png', width: 1200, height: 1500, altText: 'Harl overshirt, front' },
  images: { nodes: [{ url: 'https://cdn.example/harl-front.png', width: 1200, height: 1500 }, { url: 'https://cdn.example/harl-worn.jpg', width: 1200, height: 1600 }] },
  options: [{ name: 'Color', optionValues: [{ name: 'Moss', swatch: { color: '#5B6B47' } }, { name: 'Clay' }] }, { name: 'Size', optionValues: [{ name: 'S' }, { name: 'M' }] }],
  variants: { edges: [
    { node: { id: 'v1', availableForSale: true, quantityAvailable: 3, price: { amount: '120.00', currencyCode: 'EUR' }, compareAtPrice: { amount: '150.00', currencyCode: 'EUR' }, selectedOptions: [{ name: 'Color', value: 'Moss' }, { name: 'Size', value: 'S' }] } },
    { node: { id: 'v2', availableForSale: false, quantityAvailable: null, price: { amount: '120.00', currencyCode: 'EUR' }, selectedOptions: [{ name: 'Color', value: 'Moss' }, { name: 'Size', value: 'M' }] } },
    { node: { id: 'v3', availableForSale: true, price: { amount: '125.00', currencyCode: 'EUR' }, image: { url: 'https://cdn.example/harl-clay.png', width: 1200, height: 1500 }, selectedOptions: [{ name: 'Color', value: 'Clay' }, { name: 'Size', value: 'M' }] } },
  ] },
};
const [g] = fromShopifyProducts([product], { lengthOf: () => 74 });
const check = (ok, what) => { console.log(ok ? 'ok  ' : 'FAIL', what); if (!ok) process.exitCode = 1; };
check(g.name === 'Harl wool overshirt' && g.kind === 'Overshirt', 'name and kind');
check(g.price === 120 && g.compareAtPrice === 150 && g.currency === 'EUR', 'lowest price, the old price, currency');
check(g.colourways.map((c) => c.name).join() === 'Moss,Clay', 'colourways in the variants\' order');
check(g.colourways[0].swatch === '#5B6B47' && g.colourways[1].swatch === '#9A948C', 'swatch from the option, a neutral one without');
check(JSON.stringify(g.colourways[0].sizes) === JSON.stringify([{ label: 'S', stock: 3, variantId: 'v1' }, { label: 'M', stock: 0, variantId: 'v2' }]), 'sizes with stock');
check(g.colourways[1].sizes[0].stock === 9, 'no quantity given: 9 while for sale');
check(!g.colourways[0].side, 'front-only (no side photo)');
check(g.colourways[1].front.source.uri === 'https://cdn.example/harl-clay.png', "a colour's own variant picture is its front");
check(g.colourways[0].gallery.map((s) => s.kind).join() === 'front,worn', 'gallery: front, then worn');
check(g.length === 74, 'length from the option');
