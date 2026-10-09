/**
 * A mock market: realistic random-walk prices for 14 pairs, a few of them moving every 1–3 s, so the ticker's digit
 * flips and the shader's pulses can be seen without a backend. The first snapshot (`initial`) is fixed, so a server
 * render and the browser's first render agree; the walk starts in the browser.
 *
 *   const stream = useMemo(() => createMockTickerStream(), []);
 *   <LightfallHero ticker={stream} … />
 */
import type { MarketTick } from "../types";

export type MockPair = { symbol: string; name: string; price: number; change24h: number; /** Typical move per update, 0.001 = 0.1%. */ vol?: number };

export const MOCK_PAIRS: MockPair[] = [
  { symbol: "BTC", name: "Bitcoin", price: 98420.5, change24h: 2.41, vol: 0.0009 },
  { symbol: "ETH", name: "Ether", price: 3412.8, change24h: 1.86, vol: 0.0012 },
  { symbol: "SOL", name: "Solana", price: 182.46, change24h: -0.92, vol: 0.0018 },
  { symbol: "BNB", name: "BNB", price: 612.3, change24h: 0.44, vol: 0.001 },
  { symbol: "XRP", name: "XRP", price: 0.6142, change24h: -1.37, vol: 0.0016 },
  { symbol: "ADA", name: "Cardano", price: 0.4875, change24h: 3.02, vol: 0.0019 },
  { symbol: "AVAX", name: "Avalanche", price: 36.82, change24h: -2.15, vol: 0.002 },
  { symbol: "DOGE", name: "Dogecoin", price: 0.1634, change24h: 5.27, vol: 0.0024 },
  { symbol: "DOT", name: "Polkadot", price: 7.214, change24h: -0.58, vol: 0.0016 },
  { symbol: "LINK", name: "Chainlink", price: 18.37, change24h: 1.12, vol: 0.0017 },
  { symbol: "TON", name: "Toncoin", price: 5.482, change24h: 0.73, vol: 0.0015 },
  { symbol: "ARB", name: "Arbitrum", price: 0.9135, change24h: -3.41, vol: 0.0022 },
  { symbol: "ATOM", name: "Cosmos", price: 8.946, change24h: 0.18, vol: 0.0016 },
  { symbol: "NEAR", name: "NEAR", price: 6.128, change24h: 2.66, vol: 0.002 },
];

/** Seeded PRNG (mulberry32): the same history on the server and in the browser. */
function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A normal-ish random number (sum of three uniforms), mean 0, sd ≈ 1. */
const gauss = (r: () => number) => (r() + r() + r() - 1.5) * 2;

const round = (p: number, ref: number) => {
  const d = ref >= 100 ? 2 : ref >= 1 ? 3 : 4;
  return Math.round(p * 10 ** d) / 10 ** d;
};

export type MockTickerStream = AsyncIterable<MarketTick[]> & { readonly initial: MarketTick[] };

export function createMockTickerStream({
  pairs = MOCK_PAIRS,
  minMs = 1000,
  maxMs = 3000,
  seed = 7,
}: { pairs?: MockPair[]; minMs?: number; maxMs?: number; seed?: number } = {}): MockTickerStream {
  const r = seeded(seed);
  // Each pair gets a 24-point history that ends on its starting price.
  const state = pairs.map((p) => {
    const vol = p.vol ?? 0.0015;
    const hist = [p.price];
    for (let i = 1; i < 24; i++) hist.unshift(round(hist[0] * (1 - gauss(r) * vol * 2.2), p.price));
    return { ...p, vol, open: p.price / (1 + p.change24h / 100), hist };
  });
  const snapshot = (): MarketTick[] =>
    state.map((s) => ({
      symbol: s.symbol,
      name: s.name,
      price: s.hist[s.hist.length - 1],
      change24h: Math.round(((s.hist[s.hist.length - 1] / s.open - 1) * 100) * 100) / 100,
      sparkline: s.hist.slice(),
    }));
  const initial = snapshot();

  return {
    initial,
    // A fresh iterator per call (StrictMode iterates twice); all of them walk the same market.
    [Symbol.asyncIterator]() {
      let timer: ReturnType<typeof setTimeout> | undefined;
      let wake: ((v: IteratorResult<MarketTick[]>) => void) | null = null;
      let done = false;
      return {
        next() {
          if (done) return Promise.resolve({ done: true, value: undefined });
          return new Promise<IteratorResult<MarketTick[]>>((resolve) => {
            wake = resolve;
            timer = setTimeout(() => {
              wake = null;
              const n = 1 + Math.floor(Math.random() * 3);
              for (let i = 0; i < n; i++) {
                const s = state[Math.floor(Math.random() * state.length)];
                const last = s.hist[s.hist.length - 1];
                // A random walk with a faint pull back toward the open, so nothing drifts away over an hour.
                const pull = (s.open * (1 + 0.02) - last) / last;
                const next = round(last * (1 + (Math.random() + Math.random() + Math.random() - 1.5) * 2 * s.vol + pull * 0.002), s.price);
                if (next !== last) s.hist = [...s.hist.slice(-23), next];
              }
              resolve({ done: false, value: snapshot() });
            }, minMs + Math.random() * (maxMs - minMs));
          });
        },
        return() {
          done = true;
          clearTimeout(timer);
          wake?.({ done: true, value: undefined });
          wake = null;
          return Promise.resolve({ done: true, value: undefined });
        },
      };
    },
  };
}
