import { africaCore } from "./africa"
import { americasCore } from "./americas"
import { asiaCore } from "./asia"
import { europeCore } from "./europe"
import { iranCore } from "./iran"
import { menaCore } from "./mena"
import { oceaniaCore } from "./oceania"

/** All 31 destinations (DECISIONS B1), in the mega menu's order of regions. */
export const destinationCores = [...asiaCore, ...europeCore, ...iranCore, ...menaCore, ...africaCore, ...americasCore, ...oceaniaCore]
