import { ArrowRight, Check } from "lucide-react";
import type { CSSProperties } from "react";
import { icons } from "../hero/icons";
import { Reveal } from "./Reveal";
import type { SiteConfig } from "./site-content";
import { Spotlight } from "./Spotlight";
import { StampSeal } from "./StampSeal";

/** "The inspection": the four checks every product passes, lit up one after another as the section comes into view. */
export function InspectionSection({ copy }: { copy: SiteConfig["inspection"] }) {
  return (
    <section aria-labelledby="inspection-title" className="cmd-sec cmd-inspect">
      <div className="cmd-wrap">
        <header className="cmd-inspect-head">
          <div className="cmd-inspect-titles">
            <p className="cmd-kicker">{copy.kicker}</p>
            <h2 id="inspection-title" className="cmd-h2">
              {copy.title[0]}
              <br />
              <em>{copy.title[1]}</em>
            </h2>
          </div>
          <div className="cmd-inspect-aside">
            <p className="cmd-lede">{copy.lede}</p>
            <a href={copy.link.href} className="cmd-textlink">
              {copy.link.label}
              <ArrowRight size={16} aria-hidden="true" />
            </a>
          </div>
          <StampSeal id="inspection-seal" text={copy.seal} className="cmd-inspect-seal" />
        </header>

        <Reveal as="ol" className="cmd-steps">
          {copy.steps.map((step, i) => {
            const Icon = icons[step.icon];
            return (
              <Spotlight as="li" key={step.title} className="cmd-step cmd-ringed" style={{ "--i": i } as CSSProperties}>
                <span className="cmd-step-glow" aria-hidden="true" />
                <span className="cmd-step-bar" aria-hidden="true" />
                <span className="cmd-sheen" aria-hidden="true" />
                <div className="cmd-step-top">
                  <span className="cmd-step-icon">
                    <Icon size={20} strokeWidth={1.9} aria-hidden="true" />
                  </span>
                  <span className="cmd-step-no" aria-hidden="true">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                </div>
                <h3 className="cmd-step-title">{step.title}</h3>
                <p className="cmd-step-text">{step.text}</p>
                <span className="cmd-step-status">
                  <Check size={13} strokeWidth={3} aria-hidden="true" />
                  {copy.status}
                </span>
              </Spotlight>
            );
          })}
        </Reveal>
      </div>
    </section>
  );
}
