import Link from "next/link";
import type { SiteConfig } from "./site-content";
import { BrandMark } from "./BrandMark";

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

/** The footer: brand, three columns of links, the small print, and the name set large as a quiet sign-off. */
export function SiteFooter({ copy, brand }: { copy: SiteConfig["footer"]; brand: string }) {
  return (
    <footer className="cmd-footer">
      <div className="cmd-wrap">
        <div className="cmd-footer-top">
          <div className="cmd-footer-brand">
            <Link href="/" className="cmd-footer-logo">
              <BrandMark size={34} />
              <span>{brand}</span>
            </Link>
            <p className="cmd-footer-tagline">{copy.tagline}</p>
            <p className="cmd-footer-blurb">{copy.blurb}</p>
          </div>
          {copy.columns.map((col) => (
            <nav key={col.title} aria-label={col.title} className="cmd-footer-col">
              <h2>{col.title}</h2>
              <ul>
                {col.links.map((label) => (
                  <li key={label}>
                    <a href={`/${slug(col.title)}/${slug(label)}`}>{label}</a>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className="cmd-footer-bottom">
          <p>{copy.copyright}</p>
          <ul aria-label="Legal">
            {copy.legal.map((l) => (
              <li key={l}>
                <a href={`/${slug(l)}`}>{l}</a>
              </li>
            ))}
          </ul>
          <ul aria-label="Social">
            {copy.social.map((l) => (
              <li key={l}>
                <a href={`/social/${slug(l)}`}>{l}</a>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <p className="cmd-footer-word" aria-hidden="true">
        {brand}
      </p>
    </footer>
  );
}
