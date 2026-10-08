import type { CSSProperties, ReactNode } from "react";

/**
 * The headline. Each line rises out of its own mask and the underline draws itself afterwards, in CSS alone, so
 * the text is in the first HTML and needs no JavaScript to appear. Under reduced motion it is simply there.
 */
export function HeroHeadline({ lines, underlineWord }: { lines: readonly string[]; underlineWord?: string }) {
  // Only the first line holding the word gets the underline.
  const marked = underlineWord ? lines.findIndex((l) => l.includes(underlineWord)) : -1;
  const withUnderline = (line: string, i: number): ReactNode => {
    if (!underlineWord || i !== marked) return line;
    const at = line.indexOf(underlineWord);
    return (
      <>
        {line.slice(0, at)}
        <span className="cmd-underlined">
          {underlineWord}
          <svg className="cmd-underline" viewBox="0 0 200 24" preserveAspectRatio="none" aria-hidden="true">
            <path
              d="M3 15.5C30 9.5 62 6.8 98 7.6c27 .6 55 3.6 82 9.4M104 17.2c25-2.4 52-2 90 1.4"
              pathLength={1}
              fill="none"
              stroke="currentColor"
              strokeWidth={3.4}
              strokeLinecap="round"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
        </span>
        {line.slice(at + underlineWord.length)}
      </>
    );
  };

  return (
    <h1 className="cmd-h1">
      {lines.map((line, i) => (
        <span key={i} className="cmd-line">
          <span style={{ "--i": i } as CSSProperties}>{withUnderline(line, i)}</span>
          {i < lines.length - 1 && " "}
        </span>
      ))}
    </h1>
  );
}
