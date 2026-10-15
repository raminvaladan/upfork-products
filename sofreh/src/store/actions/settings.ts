/**
 * Settings: one patch per section save (audited with the keys that changed), branches, API keys, webhooks and
 * sessions. Integrations are simulated — nothing leaves the browser.
 */
import type { Branch, Localized, Settings } from "@/mock/types";
import { uid } from "@/store/persist";
import { audit, me, nowIso, type D } from "./util";

export function updateSettings(d: D, patch: Partial<Settings>, section: Localized) {
  const diff: Record<string, [unknown, unknown]> = {};
  for (const [k, v] of Object.entries(patch) as [keyof Settings, unknown][]) {
    if (JSON.stringify(d.settings[k]) === JSON.stringify(v)) continue;
    diff[k] = [d.settings[k], v];
  }
  if (!Object.keys(diff).length) return;
  Object.assign(d.settings, patch);
  audit(d, me(), "settings.update", { en: `changed ${section.en} settings`, fa: `تنظیمات ${section.fa} را تغییر داد` }, { type: "settings", id: Object.keys(diff).join(","), label: section.en }, diff);
}

export type BranchInput = Omit<Branch, "id">;

export function addBranch(d: D, input: BranchInput): string {
  const id = uid("br");
  d.branches[id] = { id, ...input };
  audit(d, me(), "branch.create", { en: `added the branch ${input.name.en}`, fa: `شعبهٔ ${input.name.fa} را افزود` }, { type: "branch", id, label: input.name.en });
  return id;
}

export function updateBranch(d: D, id: string, patch: Partial<BranchInput>) {
  const b = d.branches[id];
  if (!b) return;
  Object.assign(b, patch);
}

/** Creates a key and returns it in full — the only time it is shown. */
export function createApiKey(d: D, name: string): string {
  const raw = Array.from(crypto.getRandomValues(new Uint8Array(20)), (x) => x.toString(16).padStart(2, "0")).join("");
  const key = `sk_live_${raw}`;
  d.settings.apiKeys.push({ id: uid("key"), name, last4: raw.slice(-4), createdAt: nowIso(d) });
  audit(d, me(), "apikey.create", { en: `created the API key “${name}”`, fa: `کلید API «${name}» را ساخت` }, { type: "apikey", id: raw.slice(-4), label: name });
  return key;
}

export function revokeApiKey(d: D, id: string) {
  const k = d.settings.apiKeys.find((x) => x.id === id);
  if (!k) return;
  d.settings.apiKeys = d.settings.apiKeys.filter((x) => x.id !== id);
  audit(d, me(), "apikey.revoke", { en: `revoked the API key “${k.name}”`, fa: `کلید API «${k.name}» را باطل کرد` }, { type: "apikey", id: k.last4, label: k.name });
}

export function revokeSession(d: D, id: string) {
  const s = d.settings.security.sessions.find((x) => x.id === id);
  if (!s || s.current) return;
  d.settings.security.sessions = d.settings.security.sessions.filter((x) => x.id !== id);
  audit(d, me(), "session.revoke", { en: `signed out ${s.device} (${s.place.en})`, fa: `${s.device} (${s.place.fa}) را خارج کرد` }, { type: "session", id, label: s.device });
}

/** Kitchen-screen timing lives on each station (it wins over the settings default). */
export function updateStationSla(d: D, sla: Record<string, { warn: number; late: number }>) {
  for (const [id, v] of Object.entries(sla)) {
    const st = d.stations[id];
    if (!st) continue;
    st.slaWarnMin = v.warn;
    st.slaLateMin = v.late;
  }
}

/** Onboarding checklist: one step done (or undone); `finish` hides the dashboard card for good. */
export function onboardingStep(d: D, step: string, done = true) {
  d.demo.onboardingSteps[step] = done;
}

export function finishOnboarding(d: D) {
  for (const k of Object.keys(d.demo.onboardingSteps)) d.demo.onboardingSteps[k] = true;
  d.demo.onboardingDone = true;
}
