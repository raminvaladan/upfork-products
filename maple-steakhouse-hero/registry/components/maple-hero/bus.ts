// The hero's parts talk to Maple through this small object instead of React state: which plate is pointed at or
// focused, whether the doneness card is in use, touches, approvals and her lines. Nothing here re-renders anything;
// Maple's runtime reads it every frame, and the speech bubble listens for lines.

export type BusEvent =
  /** A new line for the bubble. `announce` puts it in the live region (guest-triggered lines only). */
  | { type: "say"; text: string; announce: boolean }
  /**
   * A cut was picked or a doneness committed: Maple lifts her head into the smile, then says `line`. `from` is the
   * plate that was clicked: still under the pointer, it must not pull her gaze straight back down.
   */
  | { type: "approve"; line: string; from?: HTMLElement }
  /** The intro finished (or was skipped). */
  | { type: "intro-done" };

type Listener = (e: BusEvent) => void;

export interface GazeTargetInfo {
  el: HTMLElement;
  kind: "plate" | "card";
}

export class MapleBus {
  private readonly listeners = new Set<Listener>();
  private hovered: HTMLElement | null = null;
  private focused: HTMLElement | null = null;
  private selectedEl: HTMLElement | null = null;
  private cardOn = false;
  private touch: { el: HTMLElement | null; at: number } | null = null;
  private runtimes = 0;
  private readonly pokes = new Set<() => void>();

  /** Maple's runtime is listening (approvals become a smile first; without it, lines are said at once). */
  attach(): () => void {
    this.runtimes++;
    return () => {
      this.runtimes--;
    };
  }

  get hasRuntime(): boolean {
    return this.runtimes > 0;
  }

  /** Called whenever a gaze input changes: Maple's runtime wakes its loop if it was resting. */
  onPoke(fn: () => void): () => void {
    this.pokes.add(fn);
    return () => this.pokes.delete(fn);
  }

  private poke(): void {
    for (const fn of this.pokes) fn();
  }

  on(fn: Listener): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  emit(e: BusEvent): void {
    for (const fn of this.listeners) fn(e);
  }

  say(text: string, announce = true): void {
    this.emit({ type: "say", text, announce });
  }

  approve(line: string, from?: HTMLElement): void {
    this.emit({ type: "approve", line, from });
  }

  // --- gaze inputs (called from pointer, focus and scroll handlers) ---------------------------------------------

  setHovered(el: HTMLElement | null): void {
    this.hovered = el;
    this.poke();
  }

  /** Keyboard focus only: a click must not hold her gaze after the pointer leaves. */
  setFocused(el: HTMLElement | null): void {
    this.focused = el;
    this.poke();
  }

  setSelected(el: HTMLElement | null): void {
    this.selectedEl = el;
    this.poke();
  }

  setCardActive(on: boolean): void {
    this.cardOn = on;
    this.poke();
  }

  /** A touch on the board: the plate it settled on, now. */
  touched(el: HTMLElement | null, at: number): void {
    this.touch = { el, at };
    this.poke();
  }

  /** What Maple should look at, if a plate or the card claims her: hover, then keyboard focus, then the card. */
  gazeTarget(): GazeTargetInfo | null {
    if (this.hovered) return { el: this.hovered, kind: "plate" };
    if (this.focused) return { el: this.focused, kind: "plate" };
    if (this.cardOn && this.selectedEl) return { el: this.selectedEl, kind: "card" };
    return null;
  }

  touchState(): { el: HTMLElement | null; at: number } | null {
    return this.touch;
  }
}
