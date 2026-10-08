import { ArrowRight, Check, Stethoscope } from "lucide-react";
import type { CSSProperties } from "react";
import type { Product } from "../hero/hero-config";
import { icons } from "../hero/icons";
import { Reveal } from "./Reveal";
import type { SiteConfig } from "./site-content";
import { Spotlight } from "./Spotlight";

/** "Shop by need": four tiles, each with a small working picture of what it offers. */
export function NeedsBento({ copy, fresh }: { copy: SiteConfig["needs"]; fresh: readonly Product[] }) {
  const { box, vet, nutrition } = copy;
  return (
    <section aria-labelledby="needs-title" className="cmd-sec cmd-needs">
      <div className="cmd-wrap">
        <header className="cmd-needs-head">
          <p className="cmd-kicker">{copy.kicker}</p>
          <h2 id="needs-title" className="cmd-h2">
            {copy.title} <em>{copy.titleAccent}</em>
          </h2>
        </header>

        <Reveal className="cmd-bento">
          {/* The monthly box */}
          <Spotlight as="article" className="cmd-tile cmd-tile-box cmd-ringed">
            <span className="cmd-tile-glow" aria-hidden="true" />
            <div className="cmd-tile-copy">
              <span className="cmd-tag">{box.tag}</span>
              <h3 className="cmd-tile-title cmd-tile-title-lg">{box.title}</h3>
              <p className="cmd-tile-text">{box.text}</p>
              <a href={box.cta.href} className="cmd-btn cmd-btn-primary cmd-tile-cta">
                {box.cta.label}
                <ArrowRight size={17} strokeWidth={2.4} aria-hidden="true" />
              </a>
            </div>
            <div className="cmd-box-art" aria-hidden="true">
              <svg className="cmd-box-svg" viewBox="0 0 240 210">
                <defs>
                  <linearGradient id="box-left" x1="0" x2="1" y1="0" y2="1">
                    <stop offset="0" stopColor="#c99e6e" />
                    <stop offset="1" stopColor="#9b7346" />
                  </linearGradient>
                  <linearGradient id="box-right" x1="0" x2="1" y1="0" y2="1">
                    <stop offset="0" stopColor="#b38652" />
                    <stop offset="1" stopColor="#7d5a35" />
                  </linearGradient>
                  <linearGradient id="box-top" x1="0" x2="1" y1="0" y2="1">
                    <stop offset="0" stopColor="#e6c69a" />
                    <stop offset="1" stopColor="#c9a171" />
                  </linearGradient>
                  <radialGradient id="box-shadow" cx="50%" cy="50%" r="50%">
                    <stop offset="0" stopColor="#000" stopOpacity="0.45" />
                    <stop offset="1" stopColor="#000" stopOpacity="0" />
                  </radialGradient>
                </defs>
                <ellipse cx="122" cy="196" rx="104" ry="13" fill="url(#box-shadow)" />
                <polygon points="30,62 120,102 120,192 30,152" fill="url(#box-left)" />
                <polygon points="120,102 210,62 210,152 120,192" fill="url(#box-right)" />
                <polygon points="30,62 120,22 210,62 120,102" fill="url(#box-top)" />
                <polygon points="66,46 80,40 174,82 160,88" fill="#fff" opacity="0.28" />
                <polyline points="30,62 120,102 210,62" fill="none" stroke="#fff" strokeOpacity="0.25" strokeWidth="1" />
                {/* The stamp, printed on the left face. */}
                <g transform="matrix(1 0.4444 0 1 30 62)">
                  <circle cx="45" cy="47" r="25" fill="none" stroke="#e07a2f" strokeWidth="2.4" />
                  <circle cx="45" cy="47" r="19" fill="none" stroke="#e07a2f" strokeWidth="1" strokeDasharray="2 3" />
                  <path d="M35 47.5l6.5 6.5 13-14" fill="none" stroke="#e07a2f" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
                </g>
                <g transform="matrix(1 -0.4444 0 1 120 102)" opacity="0.55">
                  <rect x="18" y="24" width="54" height="5" rx="2.5" fill="#3d2914" />
                  <rect x="18" y="34" width="36" height="5" rx="2.5" fill="#3d2914" />
                </g>
              </svg>
              {box.items.map((item, i) => {
                const Icon = icons[item.icon];
                return (
                  <span key={item.name} className="cmd-float" style={{ "--i": i } as CSSProperties}>
                    <span className="cmd-float-icon">
                      <Icon size={15} strokeWidth={2.1} />
                    </span>
                    <span className="cmd-float-name">{item.name}</span>
                    <span className="cmd-float-price">{item.price}</span>
                  </span>
                );
              })}
              <span className="cmd-box-saving">
                <Check size={13} strokeWidth={3} />
                {box.saving}
              </span>
            </div>
          </Spotlight>

          {/* Vet Desk */}
          <Spotlight as="article" className="cmd-tile cmd-tile-vet cmd-ringed">
            <span className="cmd-tile-glow" aria-hidden="true" />
            <div className="cmd-tile-copy">
              <span className="cmd-tag">{vet.tag}</span>
              <h3 className="cmd-tile-title">{vet.title}</h3>
              <div className="cmd-who">
                <span className="cmd-who-avatar">
                  <Stethoscope size={15} strokeWidth={2.1} aria-hidden="true" />
                </span>
                <span>
                  <strong>{vet.who}</strong>
                  <span className="cmd-who-status">{vet.status}</span>
                </span>
              </div>
              <a href={vet.cta.href} className="cmd-textlink">
                {vet.cta.label}
                <ArrowRight size={15} aria-hidden="true" />
              </a>
            </div>
            <div className="cmd-chat">
              <p className="cmd-bubble cmd-bubble-q">{vet.question}</p>
              <div className="cmd-bubble cmd-bubble-a">
                <span className="cmd-typing" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                </span>
                <span className="cmd-answer">{vet.answer}</span>
              </div>
            </div>
          </Spotlight>

          {/* Nutrition, decoded */}
          <Spotlight as="article" className="cmd-tile cmd-tile-label cmd-ringed">
            <span className="cmd-tile-glow" aria-hidden="true" />
            <span className="cmd-tag">{nutrition.tag}</span>
            <h3 className="cmd-tile-title">{nutrition.title}</h3>
            <div className="cmd-label" role="img" aria-label={nutrition.rows.map((r) => `${r.label} ${r.value}%`).join(", ")}>
              <span className="cmd-label-scan" aria-hidden="true" />
              {nutrition.rows.map((row, i) => (
                <div key={row.label} className="cmd-label-row" style={{ "--v": row.value / 40, "--i": i } as CSSProperties}>
                  <span>{row.label}</span>
                  <span className="cmd-label-bar">
                    <span />
                  </span>
                  <span className="tabular-nums">{row.value}%</span>
                </div>
              ))}
            </div>
            <a href={nutrition.cta.href} className="cmd-textlink">
              {nutrition.cta.label}
              <ArrowRight size={15} aria-hidden="true" />
            </a>
          </Spotlight>

          {/* New this week */}
          <Spotlight as="article" className="cmd-tile cmd-tile-new cmd-ringed">
            <span className="cmd-tile-glow" aria-hidden="true" />
            <span className="cmd-tag">{copy.fresh.tag}</span>
            <h3 className="cmd-tile-title">{copy.fresh.title}</h3>
            <div className="cmd-fan" aria-hidden="true">
              {fresh.slice(0, 3).map((p, i) => {
                const Icon = icons[p.icon];
                return (
                  <span
                    key={p.id}
                    className="cmd-fan-card"
                    style={{ "--i": i - 1, "--t1": p.tone[0], "--t2": p.tone[1] } as CSSProperties}
                  >
                    <Icon size={26} strokeWidth={1.7} />
                  </span>
                );
              })}
            </div>
            <a href={copy.fresh.cta.href} className="cmd-textlink">
              {copy.fresh.cta.label}
              <ArrowRight size={15} aria-hidden="true" />
            </a>
          </Spotlight>
        </Reveal>
      </div>
    </section>
  );
}
