/**
 * Time-based one-time passwords (RFC 6238 over RFC 4226): six digits from HMAC-SHA1 of the 30-second step, the kind every
 * authenticator app reads from an `otpauth://` QR code. In plain JavaScript and synchronous, because `crypto.subtle` is missing on the
 * LAN review server (LESSONS P5b.2) and the two-step page checks a code as its sixth box fills.
 */

export const TOTP_STEP_SECONDS = 30
export const TOTP_DIGITS = 6
/** One step either side: a phone's clock a little off still signs in, as RFC 6238 §5.2 allows. */
const WINDOW = 1

const rotl = (x: number, n: number) => (x << n) | (x >>> (32 - n))

export function sha1(data: Uint8Array): Uint8Array {
  const length = data.length
  const padded = new Uint8Array(((length + 9 + 63) >> 6) << 6)
  padded.set(data)
  padded[length] = 0x80
  const view = new DataView(padded.buffer)
  view.setUint32(padded.length - 4, length * 8)
  view.setUint32(padded.length - 8, Math.floor((length * 8) / 2 ** 32))
  let [h0, h1, h2, h3, h4] = [0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476, 0xc3d2e1f0]
  const w = new Uint32Array(80)
  for (let offset = 0; offset < padded.length; offset += 64) {
    for (let i = 0; i < 16; i++) w[i] = view.getUint32(offset + i * 4)
    for (let i = 16; i < 80; i++) w[i] = rotl((w[i - 3] as number) ^ (w[i - 8] as number) ^ (w[i - 14] as number) ^ (w[i - 16] as number), 1)
    let [a, b, c, d, e] = [h0, h1, h2, h3, h4]
    for (let i = 0; i < 80; i++) {
      const [f, k] = i < 20 ? [(b & c) | (~b & d), 0x5a827999] : i < 40 ? [b ^ c ^ d, 0x6ed9eba1] : i < 60 ? [(b & c) | (b & d) | (c & d), 0x8f1bbcdc] : [b ^ c ^ d, 0xca62c1d6]
      const next = (rotl(a, 5) + f + e + k + (w[i] as number)) >>> 0
      e = d
      d = c
      c = rotl(b, 30) >>> 0
      b = a
      a = next
    }
    h0 = (h0 + a) >>> 0
    h1 = (h1 + b) >>> 0
    h2 = (h2 + c) >>> 0
    h3 = (h3 + d) >>> 0
    h4 = (h4 + e) >>> 0
  }
  const out = new Uint8Array(20)
  const outView = new DataView(out.buffer)
  ;[h0, h1, h2, h3, h4].forEach((value, index) => outView.setUint32(index * 4, value))
  return out
}

export function hmacSha1(key: Uint8Array, message: Uint8Array): Uint8Array {
  const block = new Uint8Array(64)
  block.set(key.length > 64 ? sha1(key) : key)
  const inner = new Uint8Array(64 + message.length)
  const outer = new Uint8Array(64 + 20)
  for (let i = 0; i < 64; i++) {
    inner[i] = (block[i] as number) ^ 0x36
    outer[i] = (block[i] as number) ^ 0x5c
  }
  inner.set(message, 64)
  outer.set(sha1(inner), 64)
  return sha1(outer)
}

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567"

export function base32(bytes: Uint8Array) {
  let bits = 0
  let value = 0
  let out = ""
  for (const byte of bytes) {
    value = (value << 8) | byte
    bits += 8
    while (bits >= 5) {
      out += ALPHABET[(value >>> (bits - 5)) & 31]
      bits -= 5
    }
  }
  if (bits > 0) out += ALPHABET[(value << (5 - bits)) & 31]
  return out
}

export function fromBase32(text: string) {
  const clean = text.toUpperCase().replace(/[^A-Z2-7]/g, "")
  const out: number[] = []
  let bits = 0
  let value = 0
  for (const char of clean) {
    value = (value << 5) | ALPHABET.indexOf(char)
    bits += 5
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 255)
      bits -= 8
    }
  }
  return Uint8Array.from(out)
}

/** A new secret: 20 random bytes, the size RFC 4226 recommends for SHA-1, as base32. */
export const newTotpSecret = () => base32(crypto.getRandomValues(new Uint8Array(20)))

export const stepOf = (ms: number) => Math.floor(ms / 1000 / TOTP_STEP_SECONDS)

/** The code for one step (HOTP with the step as its counter). */
export function totpAt(secret: string, step: number) {
  const counter = new Uint8Array(8)
  const view = new DataView(counter.buffer)
  view.setUint32(0, Math.floor(step / 2 ** 32))
  view.setUint32(4, step >>> 0)
  const mac = hmacSha1(fromBase32(secret), counter)
  const offset = (mac[19] as number) & 0x0f
  const binary = (((mac[offset] as number) & 0x7f) << 24) | ((mac[offset + 1] as number) << 16) | ((mac[offset + 2] as number) << 8) | (mac[offset + 3] as number)
  return String(binary % 10 ** TOTP_DIGITS).padStart(TOTP_DIGITS, "0")
}

/** The step a typed code belongs to, within one step of now, or null. A code already used (`after` or earlier) is refused. */
export function matchTotp(secret: string, code: string, nowMs: number, after: number | null): number | null {
  const typed = code.replace(/\D/g, "")
  if (typed.length !== TOTP_DIGITS) return null
  const now = stepOf(nowMs)
  for (let step = now - WINDOW; step <= now + WINDOW; step++) {
    if (after !== null && step <= after) continue
    if (totpAt(secret, step) === typed) return step
  }
  return null
}

/** What an authenticator app reads from the QR code. The label is the issuer and the address, as the Key Uri Format asks. */
export const otpauthUri = (secret: string, email: string, issuer: string) =>
  `otpauth://totp/${encodeURIComponent(issuer)}:${encodeURIComponent(email)}?secret=${secret}&issuer=${encodeURIComponent(issuer)}&algorithm=SHA1&digits=${TOTP_DIGITS}&period=${TOTP_STEP_SECONDS}`
