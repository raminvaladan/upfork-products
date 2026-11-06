import { toLatinDigits } from "@/lib/digits"

/**
 * An honest estimate of how many guesses a password takes, in the spirit of zxcvbn but a few KB instead of 400: it looks for what
 * an attacker tries first (the most used passwords, words with a capital and a number on the end, keys in a row, years, your own
 * name) before it counts characters. So `Password1!` is "very weak", as it should be: a rule list that counts classes would call
 * it strong. Scores follow zxcvbn's bands: under 10³ guesses 0, 10⁶ 1, 10⁸ 2, 10¹⁰ 3, more 4.
 */

/** Ranked roughly by how often they're used (public breach studies), then words people build passwords from. Lower case. */
const COMMON = (
  "123456 password 123456789 12345678 12345 qwerty 1234567 111111 123123 1234567890 abc123 password1 iloveyou 1234 000000 qwerty123 " +
  "dragon monkey letmein football baseball welcome admin login master hello freedom whatever sunshine princess shadow superman " +
  "michael charlie jordan qazwsx trustno1 starwars passw0rd 654321 987654321 1q2w3e4r zaq12wsx 666666 121212 7777777 asdfgh " +
  "secret azerty qwertyuiop 112233 159753 147258 football1 access mustang batman hunter ranger buster soccer hockey killer " +
  "ninja pokemon computer internet google samsung iphone apple love angel summer winter spring autumn flower happy family " +
  "money lucky cookie cheese coffee chocolate pepper ginger orange banana purple yellow silver golden diamond rainbow butterfly " +
  "dolphin tiger lion eagle dragonfly forever heart friend baby girl boy blue green black white pink star moon sun sky ocean " +
  "beach island mountain paradise travel traveler karvan caravan holiday vacation journey adventure explorer world passport " +
  "ticket flight airport hotel tour tours booking paris london dubai istanbul rome tokyo kyoto bali iceland newyork " +
  "iran tehran persia persian esfahan isfahan shiraz tabriz mashhad kish khoda eshgh asheghetam dooset azizam ghalb " +
  "ali reza mohammad mohamad mehdi hossein hosein amir sara maryam zahra fatemeh narges nazanin ramin sina parisa mina leila " +
  "negar babak behnam majid saeed hamid javad arash kaveh omid shadi shirin yasaman setareh mahsa elham neda parsa " +
  "test guest user demo welcome1 changeme default letmein1 qwe123 asd123 zxc123 aaaaaa abcdef abcd1234"
).split(" ")
const RANK = new Map(COMMON.map((word, index) => [word, index + 1]))

const ROWS = ["qwertyuiop", "asdfghjkl", "zxcvbnm", "1234567890", "abcdefghijklmnopqrstuvwxyz", "1qaz2wsx3edc4rfv", "qazwsxedc"]
const LEET: Record<string, string> = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "@": "a", $: "s", "!": "i" }

export type StrengthWarning = "common" | "decorated" | "sequence" | "repeat" | "personal" | "date" | null
export type Strength = { score: 0 | 1 | 2 | 3 | 4; log10: number; warning: StrengthWarning; long: boolean; personal: boolean }

/** At least this many characters, NIST's floor raised, because a demo should teach the habit (DECISIONS P5b). */
export const MIN_LENGTH = 10

/** What the reader types is read the same way at sign-up and sign-in: Persian or Arabic digits become 0–9, ي becomes ی, ك becomes ک. */
export const normalizePassword = (text: string) => toLatinDigits(text.normalize("NFKC")).replace(/ي/g, "ی").replace(/ك/g, "ک")

const isLetter = (char: string) => /\p{L}/u.test(char)

/** Undo look-alike swaps only inside a word (`p@ssw0rd`), so `Password1!` keeps its digit and its "!" as what they are. */
function unleet(text: string) {
  const chars = Array.from(text)
  return chars.map((char, index) => (LEET[char] && isLetter(chars[index - 1] ?? "") && isLetter(chars[index + 1] ?? "") ? (LEET[char] as string) : char)).join("")
}

function inRow(token: string) {
  if (token.length < 3) return false
  const lower = token.toLowerCase()
  return ROWS.some((row) => row.includes(lower) || [...row].reverse().join("").includes(lower))
}

const repeated = (token: string) => token.length >= 3 && new Set(token.toLowerCase()).size === 1

/** How many words of each length a guessing list holds, roughly: a word-shaped run is guessed from those, not letter by letter. */
const WORDS_BY_LENGTH = [1, 26, 150, 1500, 4000, 8000, 12000, 15000, 20000]

/** A run of one case: a word if it could be one (Latin with a vowel, or Persian, which writes few), else random letters. Long runs may be words glued together. */
function plainRun(run: string) {
  const length = run.length
  const latin = /[a-z]/i.test(run)
  const alphabet = latin ? 26 : 32
  if (latin && !/[aeiouy]/i.test(run)) return alphabet ** length
  const words = length <= 8 ? (WORDS_BY_LENGTH[length] as number) : (WORDS_BY_LENGTH[8] as number) ** (length / 6)
  return Math.min(alphabet ** length, words)
}

/** Guesses for a capitalisation pattern: all lower is free, a first capital or all capitals doubles, anything else costs per capital. */
function caseFactor(token: string) {
  const upper = Array.from(token).filter((char) => char !== char.toLowerCase()).length
  if (upper === 0) return 1
  if (upper === token.length || (upper === 1 && token[0] !== token[0]?.toLowerCase())) return 2
  return 2 ** Math.min(upper, token.length - upper)
}

type Piece = { guesses: number; warning: StrengthWarning }

function letters(token: string, personal: string[]): Piece {
  const lower = token.toLowerCase()
  const cases = caseFactor(token)
  if (personal.some((word) => word.length >= 3 && lower.includes(word))) return { guesses: 10 * cases * 26 ** Math.max(0, lower.length - Math.max(...personal.filter((word) => lower.includes(word)).map((word) => word.length))), warning: "personal" }
  const rank = RANK.get(lower)
  if (rank) return { guesses: rank * cases, warning: "common" }
  if (repeated(token)) return { guesses: token.length * 4, warning: "repeat" }
  if (inRow(token)) return { guesses: token.length * 20 * cases, warning: "sequence" }
  // The longest known word inside, with what's left counted as random letters.
  let best: { length: number; rank: number } | null = null
  for (const [word, wordRank] of RANK) {
    if (word.length >= 4 && /^\p{L}+$/u.test(word) && lower.includes(word) && (!best || word.length > best.length)) best = { length: word.length, rank: wordRank }
  }
  const alphabet = /[a-z]/.test(lower) ? 26 : 32
  // "MyDogRex" is three words, each with its capital.
  const runs = token.match(/\p{Lu}?\p{Ll}+|\p{Lu}+(?!\p{Ll})|\p{L}+/gu) ?? [token]
  const random = runs.reduce((product, run) => product * plainRun(run.toLowerCase()) * caseFactor(run), 1)
  if (best) return { guesses: Math.min(random, best.rank * alphabet ** (token.length - best.length) * cases), warning: token.length - best.length <= 2 ? "common" : null }
  return { guesses: random, warning: null }
}

function digits(token: string): Piece {
  if (/^(19|20)\d{2}$/.test(token) || /^(13|14)\d{2}$/.test(token)) return { guesses: 150, warning: "date" }
  if (repeated(token)) return { guesses: token.length * 4, warning: "repeat" }
  if (inRow(token)) return { guesses: token.length * 10, warning: "sequence" }
  if (token.length >= 6 && /^\d{6,8}$/.test(token) && /(19|20|13|14)\d{2}/.test(token)) return { guesses: 365 * 120, warning: "date" }
  return { guesses: 10 ** token.length, warning: null }
}

/** The usual one or two marks on the end of a word are cheap: people pick from a handful. */
const symbols = (token: string, afterWord: boolean): Piece => ({ guesses: afterWord && token.length <= 2 && /^[!@#$.?*_-]+$/.test(token) ? 8 ** token.length : 33 ** token.length, warning: null })

export function passwordStrength(raw: string, about: { name?: string; email?: string } = {}): Strength {
  const text = normalizePassword(raw)
  const length = Array.from(text).length
  const personal = [about.name ?? "", ...(about.email ?? "").split("@").slice(0, 1)]
    .flatMap((part) => normalizePassword(part).toLowerCase().split(/[^\p{L}\p{N}]+/u))
    .filter((word) => word.length >= 3)
  if (length === 0) return { score: 0, log10: 0, warning: null, long: false, personal: false }

  const plain = unleet(text)
  const whole = plain.toLowerCase()
  const tokens = plain.match(/\p{L}+|\p{N}+|[^\p{L}\p{N}]+/gu) ?? [plain]
  let guesses = 1
  let warning: StrengthWarning = null
  let commonWords = 0
  const words = tokens.filter((token) => /\p{L}/u.test(token)).length
  tokens.forEach((token, index) => {
    const kind = /\p{L}/u.test(token) ? "letters" : /\p{N}/u.test(token) ? "digits" : "symbols"
    const piece = kind === "letters" ? letters(token, personal) : kind === "digits" ? digits(token) : symbols(token, index > 0 && /\p{L}/u.test(tokens[index - 1] ?? ""))
    if (kind === "letters" && piece.warning === "common") commonWords += 1
    guesses *= piece.guesses
    warning ??= piece.warning
  })
  // One known word with digits or marks around it is the pattern; several words are a passphrase, even if one is common.
  const wordWithDecor = words === 1 && commonWords === 1 && tokens.length > 1
  // The order of the pieces is one more thing to guess, but only a little.
  guesses *= Math.max(1, tokens.length)

  const rank = RANK.get(whole) ?? RANK.get(text.toLowerCase())
  if (rank) {
    guesses = Math.min(guesses, rank)
    warning = "common"
  }
  // A short chunk said over and over ("abcabcabc") is the chunk and a count.
  const typed = text.toLowerCase()
  const chunk = /^(.+?)\1+$/.exec(typed)?.[1]
  if (chunk && chunk.length < typed.length) {
    guesses = Math.min(guesses, 10 ** passwordStrength(chunk).log10 * (typed.length / chunk.length))
    warning = "repeat"
  }
  if (wordWithDecor && warning === "common") warning = "decorated"

  const log10 = Math.log10(Math.max(1, guesses))
  const banded = log10 < 3 ? 0 : log10 < 6 ? 1 : log10 < 8 ? 2 : log10 < 10 ? 3 : 4
  // A known word dressed up, or your own name, is never better than weak, however long the dressing.
  const final = warning as StrengthWarning
  const score = (final === "decorated" || final === "personal" ? Math.min(banded, 1) : banded) as Strength["score"]
  return { score, log10, warning: final, long: length >= MIN_LENGTH, personal: final === "personal" }
}

/** What the form accepts: long enough, not about you, and at least "fair". */
export const acceptable = (strength: Strength) => strength.long && !strength.personal && strength.score >= 2
