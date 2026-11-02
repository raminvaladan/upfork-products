import { BlankClient } from "../fixture-clients"

/** The baseline for the weight measurements: a client component that imports nothing from the data layer. */
export default function BlankFixture() {
  return <BlankClient />
}
