#!/usr/bin/env node
/**
 * Draws and fetches the demo chat's image attachments into public/images/chat/, then writes
 * components/chat/media.ts (sizes + blur placeholders) and public/images/chat/CREDITS.md.
 *
 *   node scripts/make-media.mjs      (or: npm run media)
 *
 * Two are free Unsplash photos (a whiteboard and an office). The rest are design files drawn here in HTML and
 * screenshotted with Chrome (PARLEY_CHROME, or the usual install paths): a moodboard, two expo-booth renders,
 * the chat module in light and dark, empty-state icons, a rollout dashboard and an onboarding flow. Nothing
 * shows a real company's brand.
 */
import fs from "node:fs/promises"
import { existsSync } from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import sharp from "sharp"
import { chromium } from "playwright-core"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const outDir = path.join(root, "public", "images", "chat")
await fs.mkdir(outDir, { recursive: true })

const PHOTOS = [
  {
    key: "whiteboard",
    file: "prospect-whiteboard.webp",
    photo: "1677506048148-0c914dd8197b",
    page: "a-white-board-with-sticky-notes-attached-to-it-JXyY3jRV9oI",
    by: "Paymo",
    user: "paymo",
  },
  {
    key: "customerOffice",
    file: "customer-story-hero.webp",
    photo: "1758691737124-05c5bffe46f0",
    page: "diverse-team-collaborating-around-a-laptop-in-office-yd_RKGH_RH4",
    by: "Vitaly Gariev",
    user: "silverkblack",
  },
]

const FONT = `font-family: "Segoe UI Variable Text", "Segoe UI", system-ui, -apple-system, "Helvetica Neue", Arial, sans-serif;`
const BASE = `*{box-sizing:border-box;margin:0;padding:0}html,body{width:100%;height:100%}body{${FONT}-webkit-font-smoothing:antialiased;}`

const svgIcon = (d, size = 28, stroke = "currentColor", width = 1.6) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`

/* ───────────── Design files ───────────── */

function chatModule(dark) {
  const c = dark
    ? { bg: "#0a0a0a", card: "#171717", fg: "#fafafa", muted: "#262626", mf: "#a1a1a1", border: "rgba(255,255,255,.1)", primary: "#e5e5e5", pf: "#171717" }
    : { bg: "#f5f5f5", card: "#ffffff", fg: "#0a0a0a", muted: "#f5f5f5", mf: "#737373", border: "#e5e5e5", primary: "#171717", pf: "#fafafa" }
  const row = (name, msg, time, unread, sel, initials, shade) => `
    <div style="display:flex;gap:14px;align-items:center;padding:12px 14px;border-radius:12px;${sel ? `background:${c.muted};` : ""}">
      <div style="width:44px;height:44px;border-radius:50%;background:${shade};display:flex;align-items:center;justify-content:center;font-weight:600;font-size:15px;color:${c.fg}">${initials}</div>
      <div style="flex:1;min-width:0">
        <div style="display:flex;justify-content:space-between;font-size:15px;font-weight:${unread ? 700 : 500}"><span>${name}</span><span style="font-size:12px;color:${unread ? c.fg : c.mf};font-family:Consolas,monospace">${time}</span></div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-top:3px;font-size:13.5px;color:${c.mf}"><span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${msg}</span>${unread ? `<span style="min-width:20px;height:20px;border-radius:10px;background:${c.primary};color:${c.pf};font-size:11px;display:flex;align-items:center;justify-content:center;font-weight:600">${unread}</span>` : ""}</div>
      </div>
    </div>`
  const shades = dark ? ["#3a3a3a", "#2e2e2e", "#333", "#404040", "#2a2a2a", "#363636"] : ["#e5e5e5", "#ececec", "#dedede", "#e9e9e9", "#e2e2e2", "#d9d9d9"]
  const bubbleIn = (t, w) => `<div style="align-self:flex-start;max-width:${w}px;background:${c.muted};color:${c.fg};padding:10px 14px;border-radius:18px 18px 18px 6px;font-size:14.5px;line-height:22px">${t}</div>`
  const bubbleOut = (t, w) => `<div style="align-self:flex-end;max-width:${w}px;background:${c.primary};color:${c.pf};padding:10px 14px;border-radius:18px 18px 6px 18px;font-size:14.5px;line-height:22px">${t}</div>`
  return {
    width: 1600,
    height: 1000,
    html: `<style>${BASE}body{background:${c.bg};color:${c.fg};padding:56px}</style>
    <div style="height:100%;display:flex;border-radius:22px;overflow:hidden;background:${c.card};border:1px solid ${c.border};box-shadow:0 30px 80px rgba(0,0,0,${dark ? 0.5 : 0.08})">
      <div style="width:430px;border-right:1px solid ${c.border};display:flex;flex-direction:column">
        <div style="height:76px;display:flex;align-items:center;gap:14px;padding:0 22px;border-bottom:1px solid ${c.border}"><div style="width:36px;height:36px;border-radius:50%;background:${shades[3]}"></div><div style="font-size:21px;font-weight:650">Chats</div></div>
        <div style="padding:16px 18px 8px"><div style="height:42px;border-radius:10px;border:1px solid ${c.border};padding:0 14px;display:flex;align-items:center;color:${c.mf};font-size:14px">Search conversations…</div></div>
        <div style="display:flex;gap:22px;padding:6px 22px 0;font-size:14px;color:${c.mf};border-bottom:1px solid ${c.border}"><span style="color:${c.fg};font-weight:600;border-bottom:2px solid ${c.fg};padding-bottom:10px">All</span><span>Unread</span><span>Groups</span><span>Favourites</span></div>
        <div style="padding:10px">
          ${row("Product Team", "Michael: Let us lock scope tomorrow.", "4:12 PM", 3, true, "PT", shades[0])}
          ${row("Sarah Johnson", "Can we present this on Friday?", "3:58 PM", 2, false, "SJ", shades[1])}
          ${row("Design Review", "Thanks — linking it in the draft.", "2:20 PM", 0, false, "DR", shades[2])}
          ${row("Leadership", "Keep the product section to 10 min.", "Sat", 0, false, "L", shades[4])}
          ${row("David Park", "Merged. Deploying to staging now.", "Tue", 0, false, "DP", shades[5])}
        </div>
      </div>
      <div style="flex:1;display:flex;flex-direction:column">
        <div style="height:76px;display:flex;align-items:center;gap:14px;padding:0 26px;border-bottom:1px solid ${c.border}"><div style="width:44px;height:44px;border-radius:13px;background:${shades[0]}"></div><div><div style="font-size:17px;font-weight:650">Product Team</div><div style="font-size:13px;color:${c.mf}">4 members, 2 online</div></div></div>
        <div style="flex:1;display:flex;flex-direction:column;gap:6px;padding:26px 30px;justify-content:flex-end">
          <div style="align-self:center;font-size:12px;color:${c.mf};border:1px solid ${c.border};border-radius:999px;padding:5px 12px;margin-bottom:10px">Today</div>
          ${bubbleIn("Can marketing get a feature list by Monday?", 420)}
          ${bubbleIn("I can pull one together from the handoff doc.", 420)}
          ${bubbleOut("Perfect. Let us lock scope in tomorrow’s standup.", 440)}
          <div style="align-self:flex-start;display:flex;gap:6px;padding:12px 16px;background:${c.muted};border-radius:18px 18px 18px 6px;margin-top:6px">${[0, 1, 2].map((i) => `<span style="width:7px;height:7px;border-radius:50%;background:${c.mf};opacity:${0.5 + i * 0.2}"></span>`).join("")}</div>
        </div>
        <div style="margin:0 26px 26px;border:1px solid ${c.border};border-radius:16px;height:110px;padding:16px 18px;color:${c.mf};font-size:15px">Type your message...</div>
      </div>
    </div>`,
  }
}

const emptyStates = {
  width: 1600,
  height: 1000,
  html: `<style>${BASE}body{background:#fafafa;color:#0a0a0a;padding:70px 80px}
    .grid{display:grid;grid-template-columns:repeat(3,1fr);gap:28px;height:100%}
    .card{background:#fff;border:1px solid #e5e5e5;border-radius:22px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:30px}
    .icon{width:96px;height:96px;border-radius:50%;background:#f5f5f5;display:flex;align-items:center;justify-content:center;color:#525252;margin-bottom:22px;position:relative}
    .icon::after{content:"";position:absolute;inset:-10px;border-radius:50%;border:1px dashed #e5e5e5}
    h3{font-size:22px;font-weight:650;letter-spacing:-.01em}p{font-size:15px;color:#737373;margin-top:6px;line-height:22px}</style>
    <div class="grid">
      <div class="card"><div class="icon">${svgIcon('<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>', 40)}</div><h3>No conversations</h3><p>Start a chat with someone from your team.</p></div>
      <div class="card"><div class="icon">${svgIcon('<path d="M18 6 7 17l-5-5"/><path d="m22 10-7.5 7.5L13 16"/>', 40)}</div><h3>You're all caught up.</h3><p>New messages will show up here.</p></div>
      <div class="card"><div class="icon">${svgIcon('<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>', 40)}</div><h3>No results</h3><p>Try another name or a word from the message.</p></div>
      <div class="card"><div class="icon">${svgIcon('<path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z"/>', 40)}</div><h3>No favourites yet</h3><p>Star a chat to keep it one click away.</p></div>
      <div class="card"><div class="icon">${svgIcon('<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>', 40)}</div><h3>No groups yet</h3><p>Bring a few people together in one place.</p></div>
      <div class="card"><div class="icon">${svgIcon('<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>', 40)}</div><h3>Say hello</h3><p>This is the beginning of your conversation.</p></div>
    </div>`,
}

const rolloutDashboard = (() => {
  const points = [0.14, 0.13, 0.15, 0.12, 0.13, 0.12, 0.14, 0.12, 0.11, 0.12, 0.13, 0.12, 0.12, 0.11, 0.12, 0.12, 0.11, 0.12, 0.12, 0.11]
  const latency = [190, 188, 192, 186, 185, 187, 184, 186, 183, 185, 184, 182, 185, 184, 183, 184, 182, 184, 183, 184]
  const W = 980
  const H = 300
  const path = (vals, min, max) =>
    vals.map((v, i) => `${i ? "L" : "M"}${(i / (vals.length - 1)) * W},${H - ((v - min) / (max - min)) * H}`).join(" ")
  return {
    width: 1600,
    height: 1000,
    html: `<style>${BASE}body{background:#0a0a0a;color:#fafafa;padding:48px 56px}
      .k{background:#171717;border:1px solid rgba(255,255,255,.1);border-radius:16px;padding:22px 24px}
      .l{font-size:14px;color:#a1a1a1}.v{font-size:36px;font-weight:650;margin-top:8px;font-family:Consolas,monospace;letter-spacing:-.02em}
      .s{font-size:13px;color:#a1a1a1;margin-top:6px}</style>
      <div style="display:flex;justify-content:space-between;align-items:center"><div><div style="font-size:15px;color:#a1a1a1">Platform migration</div><div style="font-size:30px;font-weight:650;margin-top:4px">Rollout — canary</div></div>
      <div style="display:flex;gap:10px;font-size:14px"><span style="padding:8px 14px;border-radius:999px;background:#171717;border:1px solid rgba(255,255,255,.1)">Last 6 hours</span><span style="padding:8px 14px;border-radius:999px;background:#e5e5e5;color:#171717;font-weight:600">● Healthy</span></div></div>
      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:18px;margin-top:28px">
        <div class="k"><div class="l">Error rate</div><div class="v">0.12%</div><div class="s">flat since canary · −0.02</div></div>
        <div class="k"><div class="l">p95 latency</div><div class="v">184 ms</div><div class="s">−6 ms vs. old stack</div></div>
        <div class="k"><div class="l">Traffic on new stack</div><div class="v">25%</div><div class="s">next step 50% at 18:00</div></div>
        <div class="k"><div class="l">Rollbacks</div><div class="v">0</div><div class="s">flag flip &lt; 1 min</div></div>
      </div>
      <div style="display:grid;grid-template-columns:1.6fr 1fr;gap:18px;margin-top:18px">
        <div class="k"><div style="display:flex;justify-content:space-between"><div class="l">Error rate and p95 latency</div><div class="l">● errors &nbsp; ○ latency</div></div>
          <svg width="${W}" height="${H + 30}" viewBox="0 -10 ${W} ${H + 30}" style="margin-top:18px;width:100%">
            ${[0, 1, 2, 3].map((i) => `<line x1="0" x2="${W}" y1="${(i * H) / 3}" y2="${(i * H) / 3}" stroke="rgba(255,255,255,.08)"/>`).join("")}
            <path d="${path(latency, 160, 200)}" fill="none" stroke="#737373" stroke-width="3" stroke-dasharray="7 7"/>
            <path d="${path(points, 0, 0.3)} L${W},${H} L0,${H} Z" fill="rgba(229,229,229,.07)"/>
            <path d="${path(points, 0, 0.3)}" fill="none" stroke="#e5e5e5" stroke-width="3.5"/>
            <line x1="${W * 0.35}" x2="${W * 0.35}" y1="0" y2="${H}" stroke="rgba(255,255,255,.35)" stroke-dasharray="4 6"/>
            <text x="${W * 0.35 + 10}" y="18" fill="#a1a1a1" font-size="14">canary 5% → 25%</text>
          </svg></div>
        <div class="k"><div class="l">Stages</div>
          ${[
            ["Canary 1%", "done", "09:00"],
            ["Canary 5%", "done", "11:30"],
            ["25% of traffic", "live", "14:00"],
            ["50% of traffic", "next", "18:00"],
            ["100%", "planned", "Thu"],
          ]
            .map(
              ([n, s, t]) => `<div style="display:flex;align-items:center;gap:14px;margin-top:20px">
                <span style="width:22px;height:22px;border-radius:50%;${s === "done" ? "background:#e5e5e5" : s === "live" ? "border:6px solid #e5e5e5" : "border:2px solid #525252"}"></span>
                <span style="flex:1;font-size:16px;${s === "planned" || s === "next" ? "color:#a1a1a1" : ""}">${n}</span>
                <span style="font-family:Consolas,monospace;font-size:14px;color:#a1a1a1">${t}</span></div>`
            )
            .join("")}
        </div>
      </div>`,
  }
})()

const onboarding = {
  width: 1600,
  height: 1000,
  html: `<style>${BASE}body{background:#f5f5f5;color:#0a0a0a;padding:60px 70px;display:flex;flex-direction:column}
    .row{display:flex;align-items:center;gap:28px;flex:1;margin-top:34px}
    .screen{flex:1;height:100%;background:#fff;border:1px solid #e5e5e5;border-radius:26px;padding:34px 30px;display:flex;flex-direction:column;box-shadow:0 20px 50px rgba(0,0,0,.05)}
    .step{font-size:13px;color:#737373;font-family:Consolas,monospace}.t{font-size:26px;font-weight:650;margin-top:10px;letter-spacing:-.01em}.d{font-size:15px;color:#737373;margin-top:8px;line-height:23px}
    .field{height:48px;border:1px solid #e5e5e5;border-radius:12px;margin-top:14px;padding:0 16px;display:flex;align-items:center;font-size:15px;color:#737373}
    .btn{height:50px;border-radius:12px;background:#171717;color:#fafafa;display:flex;align-items:center;justify-content:center;font-weight:600;font-size:16px;margin-top:auto}
    .arrow{color:#a3a3a3;font-size:30px}.chip{display:inline-flex;align-items:center;gap:8px;height:36px;padding:0 12px 0 6px;border-radius:999px;background:#f5f5f5;font-size:14px;margin:6px 6px 0 0}
    .dot{width:26px;height:26px;border-radius:50%;background:#d4d4d4}</style>
    <div style="display:flex;justify-content:space-between;align-items:end"><div><div style="font-size:15px;color:#737373">Onboarding flow · v4</div><div style="font-size:32px;font-weight:650;margin-top:4px">Three steps, one decision each</div></div><div style="font-size:15px;color:#737373">Step 2 simplified: invite by link or e-mail</div></div>
    <div class="row">
      <div class="screen"><div class="step">01 / 03</div><div class="t">Name your workspace</div><div class="d">This is what your team sees when they join.</div><div class="field" style="color:#0a0a0a">WebLabs Studio</div><div class="field">weblabs.studio/chat</div><div class="btn">Continue</div></div>
      <div class="arrow">→</div>
      <div class="screen" style="outline:3px solid #171717;outline-offset:6px"><div class="step">02 / 03</div><div class="t">Invite your team</div><div class="d">Paste e-mails or share one link. You can do this later.</div>
        <div class="field" style="height:auto;min-height:48px;flex-wrap:wrap;padding:6px 10px">${["Sarah", "Michael", "Emma"].map((n) => `<span class="chip"><span class="dot"></span>${n}</span>`).join("")}</div>
        <div class="field" style="justify-content:space-between"><span>app.example.com/chat/invite</span><span style="color:#0a0a0a;font-weight:600">Copy</span></div><div class="btn">Send 3 invites</div></div>
      <div class="arrow">→</div>
      <div class="screen"><div class="step">03 / 03</div><div class="t">Say hello</div><div class="d">Your first channel is ready. Post something for the team.</div>
        <div style="margin-top:22px;display:flex;flex-direction:column;gap:8px"><div style="align-self:flex-start;background:#f5f5f5;border-radius:16px 16px 16px 6px;padding:10px 14px;font-size:15px">Welcome to WebLabs Studio 👋</div><div style="align-self:flex-end;background:#171717;color:#fafafa;border-radius:16px 16px 6px 16px;padding:10px 14px;font-size:15px">Glad to be here!</div></div><div class="btn">Open chat</div></div>
    </div>`,
}

const moodboard = {
  width: 1200,
  height: 630,
  html: `<style>${BASE}body{background:#ececec;padding:26px;display:grid;grid-template-columns:1.25fr 1fr 1fr;grid-template-rows:1fr 1fr;gap:16px}
    .t{border-radius:18px;overflow:hidden;position:relative}.lab{position:absolute;left:18px;bottom:16px;font-size:13px;letter-spacing:.04em;text-transform:uppercase}</style>
    <div class="t" style="grid-row:span 2;background:#0a0a0a;color:#fafafa;padding:34px;display:flex;flex-direction:column;justify-content:space-between"><div style="font-size:15px;opacity:.6">Brand refresh 2026</div><div style="font-size:62px;line-height:1;font-weight:700;letter-spacing:-.03em">Ship<br/>calmer<br/>releases.</div><div style="font-size:15px;opacity:.6">Voice: plain, confident, unhurried</div></div>
    <div class="t" style="background:#fafafa;padding:22px;display:flex;flex-direction:column;justify-content:center"><div style="font-size:110px;font-weight:600;letter-spacing:-.05em;line-height:.9">Aa</div><div style="font-size:14px;color:#737373;margin-top:10px">Grotesk · 400 / 600 / 700</div></div>
    <div class="t" style="display:grid;grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr">${["#0a0a0a", "#525252", "#d4d4d4", "#f5f5f5"].map((c) => `<div style="background:${c}"></div>`).join("")}<span class="lab" style="color:#fafafa;mix-blend-mode:difference">Palette</span></div>
    <div class="t" style="background:radial-gradient(120% 90% at 20% 10%,#f5f5f5 0%,#c9c9c9 45%,#8a8a8a 100%)"><div style="position:absolute;inset:auto 24px 24px auto;width:120px;height:120px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff,#bdbdbd 60%,#777)"></div><span class="lab" style="color:#171717">Light, soft shadows</span></div>
    <div class="t" style="background:#fafafa;padding:22px;display:flex;flex-direction:column;gap:10px;justify-content:center">${[100, 80, 92, 64].map((w, i) => `<div style="height:${i ? 10 : 18}px;width:${w}%;border-radius:6px;background:${i ? "#d4d4d4" : "#171717"}"></div>`).join("")}<span class="lab" style="color:#737373">Layout rhythm</span></div>`,
}

function booth(option) {
  const two = option === 2
  return {
    width: 1600,
    height: 1067,
    html: `<style>${BASE}body{background:linear-gradient(#e9e9e9,#d6d6d6 62%,#c8c8c8);overflow:hidden;display:flex;align-items:center;justify-content:center;perspective:1800px}
      .scene{position:relative;width:1200px;height:760px;transform-style:preserve-3d;transform:rotateX(8deg) rotateY(-14deg)}
      .floor{position:absolute;left:-60px;right:-60px;bottom:-40px;height:330px;background:linear-gradient(#f2f2f2,#dcdcdc);transform:rotateX(78deg);transform-origin:bottom;border-radius:6px;box-shadow:0 -30px 80px rgba(0,0,0,.08) inset}
      .wall{position:absolute;left:40px;right:40px;top:0;height:560px;background:#0e0e0e;border-radius:6px;color:#fafafa;padding:64px 70px;box-shadow:0 40px 90px rgba(0,0,0,.25)}
      .side{position:absolute;right:40px;top:0;width:260px;height:560px;background:#1c1c1c;transform:rotateY(-80deg);transform-origin:right}
      .screen{position:absolute;background:#262626;border:8px solid #111;border-radius:10px;overflow:hidden}
      .screen i{display:block;height:10px;border-radius:5px;background:#5b5b5b;margin:12px 14px}
      .tag{position:absolute;left:44px;top:40px;font-size:18px;color:#525252;background:rgba(255,255,255,.7);padding:8px 14px;border-radius:999px;font-weight:600}</style>
      <div class="tag">Option ${option} — ${two ? "demo counter" : "open stand"} · agency render</div>
      <div class="scene">
        <div class="floor"></div>
        <div class="wall">
          <div style="font-size:22px;opacity:.6;letter-spacing:.08em">WEBLABS STUDIO</div>
          <div style="font-size:${two ? 104 : 92}px;font-weight:700;letter-spacing:-.035em;line-height:.95;margin-top:28px">Ship calmer<br/>releases.</div>
          <div style="font-size:24px;opacity:.65;margin-top:26px">Rollouts, rollbacks and on-call — in one place.</div>
        </div>
        <div class="side"></div>
        ${
          two
            ? `<div style="position:absolute;left:300px;right:300px;bottom:40px;height:210px;background:linear-gradient(#fafafa,#e3e3e3);border-radius:110px 110px 10px 10px;box-shadow:0 30px 60px rgba(0,0,0,.18)"><div style="position:absolute;left:50%;top:40px;transform:translateX(-50%);font-size:28px;font-weight:700;letter-spacing:-.02em;color:#171717">Live demo</div></div>
               <div class="screen" style="right:110px;top:70px;width:250px;height:156px"><i style="width:60%"></i><i style="width:80%"></i><i style="width:45%"></i></div>`
            : `<div class="screen" style="left:120px;bottom:150px;width:300px;height:190px"><i style="width:60%"></i><i style="width:85%"></i><i style="width:40%"></i></div>
               <div style="position:absolute;left:262px;bottom:40px;width:16px;height:112px;background:#2a2a2a"></div>
               <div class="screen" style="right:170px;bottom:150px;width:300px;height:190px"><i style="width:70%"></i><i style="width:50%"></i><i style="width:82%"></i></div>
               <div style="position:absolute;right:312px;bottom:40px;width:16px;height:112px;background:#2a2a2a"></div>
               <div style="position:absolute;left:520px;bottom:40px;width:200px;height:90px;border-radius:12px;background:#f7f7f7;box-shadow:0 20px 40px rgba(0,0,0,.15)"></div>`
        }
      </div>`,
  }
}

const DESIGNS = [
  { key: "moodboard", file: "brand-moodboard.webp", ...moodboard },
  { key: "boothA", file: "expo-booth-option-1.webp", ...booth(1) },
  { key: "boothB", file: "expo-booth-option-2.webp", ...booth(2) },
  { key: "chatLight", file: "chat-module-light.webp", ...chatModule(false) },
  { key: "chatDark", file: "chat-module-dark.webp", ...chatModule(true) },
  { key: "emptyStates", file: "empty-state-icons.webp", ...emptyStates },
  { key: "rolloutDashboard", file: "rollout-dashboard.webp", ...rolloutDashboard },
  { key: "onboarding", file: "onboarding-flow.webp", ...onboarding },
]

function chromePath() {
  const candidates = [
    process.env.PARLEY_CHROME,
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
  ].filter(Boolean)
  const found = candidates.find((p) => existsSync(p))
  if (!found) throw new Error("Chrome not found: set PARLEY_CHROME to its path.")
  return found
}

async function blur(file) {
  const buf = await sharp(file).resize(16, null, { fit: "inside" }).webp({ quality: 50 }).toBuffer()
  return `data:image/webp;base64,${buf.toString("base64")}`
}

const manifest = {}

for (const p of PHOTOS) {
  const url = `https://images.unsplash.com/photo-${p.photo}?ixlib=rb-4.1.0&w=1600&h=1067&fit=crop&fm=jpg&q=85`
  const res = await fetch(url)
  if (!res.ok) throw new Error(`${p.file}: HTTP ${res.status}`)
  const file = path.join(outDir, p.file)
  await sharp(Buffer.from(await res.arrayBuffer())).resize(1600, 1067, { fit: "cover" }).webp({ quality: 80 }).toFile(file)
  manifest[p.key] = { src: `/images/chat/${p.file}`, width: 1600, height: 1067, blurDataURL: await blur(file) }
  console.log(`public/images/chat/${p.file}`)
}

const browser = await chromium.launch({ executablePath: chromePath() })
try {
  for (const d of DESIGNS) {
    const page = await browser.newPage({ viewport: { width: d.width, height: d.height }, deviceScaleFactor: 1 })
    await page.setContent(`<!doctype html><html><head><meta charset="utf-8"></head><body>${d.html}</body></html>`)
    await page.waitForTimeout(150)
    const png = await page.screenshot({ type: "png" })
    await page.close()
    const file = path.join(outDir, d.file)
    await sharp(png).webp({ quality: 82 }).toFile(file)
    manifest[d.key] = { src: `/images/chat/${d.file}`, width: d.width, height: d.height, blurDataURL: await blur(file) }
    console.log(`public/images/chat/${d.file}`)
  }
} finally {
  await browser.close()
}

const order = ["moodboard", "boothA", "boothB", "chatLight", "chatDark", "emptyStates", "rolloutDashboard", "whiteboard", "customerOffice", "onboarding"]
const entries = order
  .map((k) => {
    const m = manifest[k]
    return `  ${k}: {\n    src: "${m.src}",\n    width: ${m.width},\n    height: ${m.height},\n    blurDataURL:\n      "${m.blurDataURL}",\n  },`
  })
  .join("\n")
await fs.writeFile(
  path.join(root, "components", "chat", "media.ts"),
  `// Written by scripts/make-media.mjs: the demo's image attachments with their sizes and blur placeholders.
// Run \`npm run media\` to draw and fetch them again.

export interface MediaImage {
  src: string
  width: number
  height: number
  blurDataURL?: string
}

export const MEDIA = {
${entries}
} satisfies Record<string, MediaImage>
`
)

await fs.writeFile(
  path.join(outDir, "CREDITS.md"),
  `# Chat attachment credits

Two of the demo's image attachments are free photos from [Unsplash](https://unsplash.com), used under the
[Unsplash License](https://unsplash.com/license) (free to use commercially, no attribution required; credited
anyway). The other images are design files drawn in HTML by \`scripts/make-media.mjs\` for this demo; the
workspace name on them (WebLabs Studio) is invented.

| File | Photographer | Source page |
| --- | --- | --- |
${PHOTOS.map((p) => `| \`${p.file}\` | [${p.by}](https://unsplash.com/@${p.user}) | https://unsplash.com/photos/${p.page} |`).join("\n")}
${DESIGNS.map((d) => `| \`${d.file}\` | drawn by \`scripts/make-media.mjs\` | — |`).join("\n")}
`
)
console.log("components/chat/media.ts and public/images/chat/CREDITS.md written")
