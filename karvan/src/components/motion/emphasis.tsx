/** "Journeys, *beautifully* orchestrated." The word between stars is the one emphasised word of a headline (brief §5.2). No animation and no `motion`, so a server page can use it. */
export function parseEmphasis(text: string) {
  return text
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => {
      const match = word.match(/^\*(.+)\*([^*]*)$/)
      return match ? { word: match[1], tail: match[2], em: true } : { word, tail: "", em: false }
    })
}

/** A headline with its emphasised word. */
export function EmphasisText({ text }: { text: string }) {
  const words = parseEmphasis(text)
  return (
    <>
      {words.map(({ word, tail, em }, index) => (
        <span key={index}>
          {em ? <em className="type-em">{word}</em> : word}
          {tail}
          {index < words.length - 1 ? " " : ""}
        </span>
      ))}
    </>
  )
}
