import path from "node:path"

import { CACHE, sha1 } from "./net"
import type { Slot } from "../manifest"
import type { Candidate } from "../providers/types"

export const candidateFile = (slot: string) => path.join(CACHE, "candidates", `${slot}.json`)
export const thumbFile = (candidate: Pick<Candidate, "provider" | "id">) => path.join(CACHE, "thumbs", `${sha1(`${candidate.provider}:${candidate.id}`)}.jpg`)
export const fullFile = (candidate: Pick<Candidate, "provider" | "id">, width: number) => path.join(CACHE, "full", `${sha1(`${candidate.provider}:${candidate.id}`)}-${width}.jpg`)

/**
 * The width to ask Wikimedia for: standard thumbnail steps only (1600 answers 400), the original when it is smaller than the step.
 * A slot that crops the picture to less than 83% of its width needs the next step up, or the crop ends under the 1600 it should be.
 */
export const fullWidthFor = (slot: Slot, crop?: readonly number[]) => (slot.maxWidth > 1920 || (crop && crop[2] < 0.83) ? 3840 : 1920)
