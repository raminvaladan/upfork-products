/**
 * A password's salted hash, PBKDF2-SHA-256, with Web Crypto where the page has it. `crypto.subtle` exists only in a secure context:
 * `https://` or `localhost`. The review server on a LAN address (`http://192.168.x.x:6600`) is neither, so there `subtle` is undefined
 * and this falls back to the same PBKDF2 in plain JavaScript (LESSONS P5b). Both give the same bytes, which `tests/unit/auth.spec.ts`
 * checks against Node's own. `crypto.getRandomValues` works everywhere, so salts and tokens never need the fallback.
 *
 * A real site hashes on its server, with Argon2id or bcrypt and its own pepper: this is a demo's honest stand-in, so that no password is
 * ever kept as text in this browser.
 */

export const HASH_ITERATIONS = 100_000

// SHA-256's constants are the fractional parts of the first primes' roots, computed here rather than typed out.
const PRIMES: number[] = []
for (let n = 2; PRIMES.length < 64; n++) if (PRIMES.every((p) => n % p !== 0)) PRIMES.push(n)
const frac = (x: number) => ((x - Math.floor(x)) * 2 ** 32) >>> 0
const K = Uint32Array.from(PRIMES, (p) => frac(Math.cbrt(p)))
const H0 = Uint32Array.from(PRIMES.slice(0, 8), (p) => frac(Math.sqrt(p)))

const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n))

function compress(state: Uint32Array, block: Uint8Array, offset: number, w: Uint32Array) {
  for (let i = 0; i < 16; i++) {
    const j = offset + i * 4
    w[i] = ((block[j] as number) << 24) | ((block[j + 1] as number) << 16) | ((block[j + 2] as number) << 8) | (block[j + 3] as number)
  }
  for (let i = 16; i < 64; i++) {
    const a = w[i - 15] as number
    const b = w[i - 2] as number
    w[i] = ((w[i - 16] as number) + (rotr(a, 7) ^ rotr(a, 18) ^ (a >>> 3)) + (w[i - 7] as number) + (rotr(b, 17) ^ rotr(b, 19) ^ (b >>> 10))) >>> 0
  }
  let [a, b, c, d, e, f, g, h] = state as unknown as number[]
  for (let i = 0; i < 64; i++) {
    const t1 = ((h as number) + (rotr(e as number, 6) ^ rotr(e as number, 11) ^ rotr(e as number, 25)) + (((e as number) & (f as number)) ^ (~(e as number) & (g as number))) + (K[i] as number) + (w[i] as number)) >>> 0
    const t2 = ((rotr(a as number, 2) ^ rotr(a as number, 13) ^ rotr(a as number, 22)) + (((a as number) & (b as number)) ^ ((a as number) & (c as number)) ^ ((b as number) & (c as number)))) >>> 0
    h = g
    g = f
    f = e
    e = ((d as number) + t1) >>> 0
    d = c
    c = b
    b = a
    a = (t1 + t2) >>> 0
  }
  state[0] = ((state[0] as number) + (a as number)) >>> 0
  state[1] = ((state[1] as number) + (b as number)) >>> 0
  state[2] = ((state[2] as number) + (c as number)) >>> 0
  state[3] = ((state[3] as number) + (d as number)) >>> 0
  state[4] = ((state[4] as number) + (e as number)) >>> 0
  state[5] = ((state[5] as number) + (f as number)) >>> 0
  state[6] = ((state[6] as number) + (g as number)) >>> 0
  state[7] = ((state[7] as number) + (h as number)) >>> 0
}

export function sha256(data: Uint8Array): Uint8Array {
  const length = data.length
  const padded = new Uint8Array((((length + 9 + 63) >> 6) << 6))
  padded.set(data)
  padded[length] = 0x80
  const bits = length * 8
  const view = new DataView(padded.buffer)
  view.setUint32(padded.length - 8, Math.floor(bits / 2 ** 32))
  view.setUint32(padded.length - 4, bits >>> 0)
  const state = new Uint32Array(H0)
  const w = new Uint32Array(64)
  for (let offset = 0; offset < padded.length; offset += 64) compress(state, padded, offset, w)
  const out = new Uint8Array(32)
  const outView = new DataView(out.buffer)
  state.forEach((word, index) => outView.setUint32(index * 4, word))
  return out
}

function hmacFactory(key: Uint8Array) {
  const block = new Uint8Array(64)
  block.set(key.length > 64 ? sha256(key) : key)
  const inner = block.map((byte) => byte ^ 0x36)
  const outer = block.map((byte) => byte ^ 0x5c)
  return (message: Uint8Array) => {
    const first = new Uint8Array(64 + message.length)
    first.set(inner)
    first.set(message, 64)
    const second = new Uint8Array(96)
    second.set(outer)
    second.set(sha256(first), 64)
    return sha256(second)
  }
}

function writeState(state: Uint32Array, target: Uint8Array) {
  for (let i = 0; i < 8; i++) {
    const word = state[i] as number
    target[i * 4] = word >>> 24
    target[i * 4 + 1] = (word >>> 16) & 0xff
    target[i * 4 + 2] = (word >>> 8) & 0xff
    target[i * 4 + 3] = word & 0xff
  }
}

/**
 * PBKDF2-HMAC-SHA-256, 32 bytes, in plain JavaScript. Every round after the first hashes 32 bytes behind a fixed 64-byte pad, so the
 * pads' states are worked out once and each round is two compressions with nothing allocated: 100,000 rounds took 411 ms instead of
 * 2,041 in Node 22 on this laptop.
 */
export function pbkdf2Js(password: Uint8Array, salt: Uint8Array, iterations: number): Uint8Array {
  const first = new Uint8Array(salt.length + 4)
  first.set(salt)
  first[salt.length + 3] = 1
  const u = hmacFactory(password)(first)
  const out = new Uint8Array(u)
  const key = new Uint8Array(64)
  key.set(password.length > 64 ? sha256(password) : password)
  const w = new Uint32Array(64)
  const inner = new Uint32Array(H0)
  const outer = new Uint32Array(H0)
  compress(inner, key.map((byte) => byte ^ 0x36), 0, w)
  compress(outer, key.map((byte) => byte ^ 0x5c), 0, w)
  // The one block a 32-byte message makes after a 64-byte pad: the message, 0x80, zeros, and the length, 96 bytes in bits.
  const block = new Uint8Array(64)
  block[32] = 0x80
  new DataView(block.buffer).setUint32(60, 96 * 8)
  block.set(u)
  const state = new Uint32Array(8)
  for (let i = 1; i < iterations; i++) {
    state.set(inner)
    compress(state, block, 0, w)
    writeState(state, block)
    state.set(outer)
    compress(state, block, 0, w)
    writeState(state, block)
    for (let j = 0; j < 32; j++) out[j] = (out[j] as number) ^ (block[j] as number)
  }
  return out
}

const subtle = (): SubtleCrypto | null => (typeof crypto !== "undefined" && crypto.subtle ? crypto.subtle : null)

export async function pbkdf2(password: string, salt: Uint8Array, iterations = HASH_ITERATIONS): Promise<Uint8Array> {
  const bytes = new TextEncoder().encode(password)
  const api = subtle()
  if (!api) return pbkdf2Js(bytes, salt, iterations)
  const key = await api.importKey("raw", bytes, "PBKDF2", false, ["deriveBits"])
  return new Uint8Array(await api.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: salt as BufferSource, iterations }, key, 256))
}

export const randomBytes = (count: number) => crypto.getRandomValues(new Uint8Array(count))

export const toBase64Url = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")
export const fromBase64Url = (text: string) => Uint8Array.from(atob(text.replace(/-/g, "+").replace(/_/g, "/")), (char) => char.charCodeAt(0))

/** A token's or code's fingerprint for storage: the raw value never needs to be kept to check one. */
export const digest = (text: string) => toBase64Url(sha256(new TextEncoder().encode(text)))

/** Two byte strings compared in a time that doesn't depend on where they differ. */
export function sameBytes(a: Uint8Array, b: Uint8Array) {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= (a[i] as number) ^ (b[i] as number)
  return diff === 0
}
