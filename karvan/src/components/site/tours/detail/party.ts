/** The party the Trip Search Console asked for, carried over from /tours to the widget, in this tab only. A file of its own, so the listing doesn't pull the widget's store in with it. */
const PARTY_KEY = "karvan:party"

type Party = { adults?: number; children?: number; infants?: number; rooms?: number }

export function readParty(): Party | null {
  try {
    const raw = window.sessionStorage.getItem(PARTY_KEY)
    return raw ? (JSON.parse(raw) as Party) : null
  } catch {
    return null
  }
}

export function rememberParty(party: Party) {
  try {
    window.sessionStorage.setItem(PARTY_KEY, JSON.stringify(party))
  } catch {
    // Blocked storage: the widget simply starts at two adults.
  }
}
