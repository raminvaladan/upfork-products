import { Fragment, type CSSProperties, type ElementType } from "react";

/**
 * The headline, word by word: a CSS entrance that starts at once (the text is in the server HTML, so the page's
 * largest paint never waits for JavaScript), with the highlight in a warm gradient italic.
 */
export function Headline({ title, highlight, as: Tag = "h1" }: { title: string; highlight?: string; as?: ElementType }) {
  const words = title.trim().split(/\s+/);
  const lit = (highlight ?? words.slice(-2).join(" ")).trim().split(/\s+/);
  const start = findSequence(words, lit);
  const before = start < 0 ? words : words.slice(0, start);
  const after = start < 0 ? [] : words.slice(start + lit.length);
  let i = 0;
  const delay = () => ({ "--ifh-i": i++ }) as CSSProperties;

  return (
    <Tag className="ifh-title">
      {/* spaces sit between the word boxes: inside an inline-block a trailing space would collapse */}
      {before.map((word, k) => (
        <Fragment key={`b${k}`}>
          <span className="ifh-word" style={delay()}>
            {word}
          </span>{" "}
        </Fragment>
      ))}
      {start >= 0 &&
        lit.map((word, k) => (
          <Fragment key={`h${k}`}>
            <span className="ifh-word ifh-highlight" style={delay()}>
              {words[start + k]}
            </span>
            {k < lit.length - 1 ? " " : null}
          </Fragment>
        ))}
      {after.map((word, k) => (
        <Fragment key={`a${k}`}>
          {" "}
          <span className="ifh-word" style={delay()}>
            {word}
          </span>
        </Fragment>
      ))}
    </Tag>
  );
}

function findSequence(words: string[], seq: string[]) {
  const norm = (w: string) => w.toLowerCase().replace(/[^a-z0-9]/g, "");
  for (let s = 0; s + seq.length <= words.length; s++) {
    if (seq.every((w, k) => norm(words[s + k]) === norm(w))) return s;
  }
  return -1;
}
