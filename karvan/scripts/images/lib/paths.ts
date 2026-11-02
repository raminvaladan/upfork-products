import path from "node:path"

import { CACHE, sha1 } from "./net"
import type { Slot } from "../manifest"
import type { Candidate } from "../providers/types"

export const candidateFile = (slot: string) => path.join(CACHE, "candidates", `${slot}.json`)
export const thumbFile = (candidate: Pick<Candidate, "provider" | "id">) => path.join(CACHE, "thumbs", `${sha1(`${candidate.provider}:${candidate.id}`)}.jpg`)
export const fullFile = (candidate: Pick<Candidate, "provider" | "id">, width: number) => path.join(CACHE, "full", `${sha1(`${candidate.provider}:${candidate.id}`)}-${width}.jpg`)

/** The width to ask Wikimedia for: standard thumbnail steps only (1600 answers 400), the original when it is smaller than the step. */
export const fullWidthFor = (slot: Slot) => (slot.maxWidth > 1920 ? 3840 : 1920)
