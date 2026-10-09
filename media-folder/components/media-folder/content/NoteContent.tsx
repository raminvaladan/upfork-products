import type { NoteItem } from "../types";

/** A sticky note on yellow, white or dark paper, ruled faintly, with a folded corner. */
export function NoteContent({ item }: { item: NoteItem }) {
  return (
    <div className="md-note" data-paper={item.paper ?? "yellow"}>
      <p>{item.body}</p>
    </div>
  );
}
