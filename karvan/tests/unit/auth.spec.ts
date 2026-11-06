import { pbkdf2Sync } from "node:crypto"
import { readFileSync } from "node:fs"

import { expect, test } from "@playwright/test"

import { ROUTES } from "../../src/config/routes"
import { GUARDS, guardFor, LANDING } from "../../src/lib/auth/guard"
import { pbkdf2, pbkdf2Js, sha256 } from "../../src/lib/auth/hash"
import { loginHref, safeNext } from "../../src/lib/auth/next"
import { pickTours } from "../../src/lib/auth/preferences"
import { acceptable, normalizePassword, passwordStrength } from "../../src/lib/auth/strength"
import { rtlWord, shapePersian } from "../../src/lib/og/rtl"
import { storageKeys } from "../../src/lib/content/legal"

/** The sign-in pages' rules, without a browser (P5b). */

test.describe("where signing in may send someone", () => {
  test("a path on this site passes, with its query and hash, and without a locale", () => {
    expect(safeNext("/account/trips")).toBe("/account/trips")
    expect(safeNext("/tours?style=beach#top")).toBe("/tours?style=beach#top")
    expect(safeNext("/fa/account")).toBe("/account")
    expect(safeNext("%2Faccount%2Ftrips")).toBe("/account/trips")
    // Dot segments are resolved, and a path that resolves to one slash still passes.
    expect(safeNext("/tours/../deals")).toBe("/deals")
    expect(safeNext("/fa/tours/./kyoto?x=1")).toBe("/tours/kyoto?x=1")
    expect(safeNext("/fa")).toBe("/")
    expect(loginHref("/account")).toBe("/login?next=%2Faccount")
    expect(loginHref("/")).toBe("/login")
  })

  test("every way to name another site is refused, encoded or not", () => {
    const evil = [
      "//evil.example",
      "https://evil.example",
      "http://evil.example/account",
      "/\\evil.example",
      "\\\\evil.example",
      "javascript:alert(1)",
      "JaVaScRiPt:alert(1)",
      "data:text/html,hi",
      "%2F%2Fevil.example",
      "%252F%252Fevil.example",
      "%2F%5Cevil.example",
      "https%3A%2F%2Fevil.example",
      "javascript%3Aalert(1)",
      "/%09/evil.example",
      " //evil.example",
      "/login?next=/account",
      "evil.example",
      "",
      // Each passes the first look (one slash, then not a slash) and resolves to two: by a dot segment, or once the locale is taken off.
      "/x/..//evil.example",
      "/fa//evil.example",
      "/fa%2F%2Fevil.example",
      "/fa///evil.example",
      "/%2E%2E//evil.example",
      "/a/%2e%2e//evil.example",
      "/fa/.//evil.example",
      "/tours/../..//evil.example",
      "/.//evil.example",
      "/fa/..//evil.example",
    ]
    for (const raw of evil) expect(safeNext(raw), raw).toBeNull()
    for (const raw of evil) expect(loginHref(raw), raw).toBe("/login")
  })
})

test.describe("the guard's table", () => {
  test("every registry route that isn't public sits under a guarded prefix that asks for its role", () => {
    const loose = ROUTES.filter((route) => route.access !== "public" && route.kind === "page").filter((route) => guardFor(route.path) !== route.access)
    expect(loose.map((route) => `${route.path} ${route.access}`)).toEqual([])
    expect(GUARDS.map((guard) => guard.prefix)).toEqual(["/account", "/onboarding", "/admin"])
    expect(guardFor("/accounting")).toBeNull()
  })

  test("signing in lands on the home until My Karvan or the console is built, then there", () => {
    const built = (id: string) => ROUTES.find((route) => route.id === id)?.status === "built"
    expect(LANDING.traveler).toBe(built("account.overview") ? "/account" : "/")
    expect(LANDING.admin).toBe(built("admin.dashboard") ? "/admin" : "/")
  })

  test("a layout under a private prefix wraps its pages in RouteGuard, once one exists", () => {
    for (const [file, needs] of [
      ["src/app/[locale]/(account)/layout.tsx", "traveler"],
      ["src/app/[locale]/(admin)/layout.tsx", "admin"],
    ] as const) {
      let text: string
      try {
        text = readFileSync(file, "utf8")
      } catch {
        continue
      }
      expect(text, file).toContain(`<RouteGuard needs="${needs}">`)
    }
  })
})

test.describe("the strength meter tells the truth", () => {
  test("a known word dressed up is never better than weak", () => {
    for (const password of ["Password1!", "P@ssw0rd2024", "Summer2026!", "Tehran1404!", "Karvan2026", "qwerty123", "iloveyou", "aaaaaaaaaaaa", "۱۲۳۴۵۶۷۸"]) {
      const strength = passwordStrength(password)
      expect(strength.score, password).toBeLessThanOrEqual(1)
      expect(acceptable(strength), password).toBe(false)
    }
  })

  test("a name or e-mail inside a password is caught, and unrelated words pass", () => {
    expect(passwordStrength("SaraAhmadi1990", { name: "Sara Ahmadi", email: "sara@example.com" }).personal).toBe(true)
    for (const password of ["saffron-kite-harbor-lamp", "correct horse battery staple", "x7#kQ9!mZ2vB"]) expect(acceptable(passwordStrength(password)), password).toBe(true)
  })

  test("Persian digits and Arabic letters are read as what they mean, the same at sign-up and sign-in", () => {
    expect(normalizePassword("travel-demo-۲۰۲۶")).toBe("travel-demo-2026")
    expect(normalizePassword("كاروان-يك")).toBe("کاروان-یک")
  })
})

test.describe("a password's hash", () => {
  test("PBKDF2 in plain JavaScript, for a page without crypto.subtle, gives Node's bytes, and so does Web Crypto", async () => {
    const salt = new Uint8Array(16).map((_, index) => index * 7)
    for (const [password, rounds] of [["saffron-kite-harbor-lamp", 1], ["x", 2], ["k".repeat(80), 3], ["گذرواژهٔ فارسی", 2000]] as const) {
      const expected = pbkdf2Sync(password, Buffer.from(salt), rounds, 32, "sha256")
      expect(Buffer.from(pbkdf2Js(new TextEncoder().encode(password), salt, rounds)).equals(expected), password).toBe(true)
      expect(Buffer.from(await pbkdf2(password, salt, rounds)).equals(expected), password).toBe(true)
    }
    expect(Buffer.from(sha256(new TextEncoder().encode("abc"))).toString("hex")).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad")
  })
})

test.describe("Persian for the OG image", () => {
  test("letters take their joined forms, lam-alef is one glyph, and a word is put in visual order with its digits left to right", () => {
    const shaped = shapePersian("سلام")
    expect([...shaped].map((char) => char.codePointAt(0)?.toString(16))).toEqual(["feb3", "fefc", "fee1"])
    const word = rtlWord("کیوتو،")
    expect(word.startsWith("،")).toBe(true)
    expect(rtlWord("۱۴۰۵")).toBe("۱۴۰۵")
    expect(rtlWord("می\u{200c}خواهم").includes("\u{200c}")).toBe(false)
  })
})

test.describe("onboarding's picks", () => {
  const tour = (id: string, styles: string[], from: number, level: number, rating = 4.5) => ({ id, slug: id, title: id, alt: id, place: "", days: 7, from, was: null, rating, reviews: 10, photoId: "x", styles, level })
  test("a shared style comes first, then budget and pace, and a thin fit loosens rather than showing one card", () => {
    const tours = [tour("a", ["cultural"], 200_000, 2), tour("b", ["cultural"], 900_000, 5), tour("c", ["beach"], 200_000, 2), tour("d", ["cultural"], 250_000, 2), tour("e", ["cultural"], 280_000, 2, 4.8)]
    const strict = pickTours(tours, { styles: ["cultural"], budget: "1500-3000", pace: "slow" })
    expect(strict.tours.map((item) => item.id)).toEqual(["e", "a", "d"])
    expect(strict.loosened).toEqual([])
    const thin = pickTours(tours, { styles: ["cultural"], budget: "5000-plus", pace: "full" })
    expect(thin.loosened.length).toBeGreaterThan(0)
    expect(thin.tours.length).toBeGreaterThanOrEqual(3)
  })
})

test.describe("the keys the sign-in pages write", () => {
  test("each says how long it keeps what it keeps", () => {
    for (const key of ["karvan-role", "karvan-auth-tokens", "karvan-auth-cooldown", "karvan-trusted-device", "karvan-auth-flow"]) {
      const row = storageKeys.find((item) => item.key === key)
      expect(row, key).toBeTruthy()
      expect(row?.holds.en, key).toMatch(/\d+ (days|hours|minutes)|minute|tab only/)
    }
  })
})
