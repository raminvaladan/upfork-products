import { DataClient } from "../fixture-data"

/** A console page in small: nothing from the server, every read through a hook, once the page is up. */
export default function DataFixture() {
  return <DataClient />
}
