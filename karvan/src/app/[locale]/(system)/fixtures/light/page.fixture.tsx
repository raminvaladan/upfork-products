import { LightClient } from "../fixture-light"

/** A client component that imports a hook and a service, and doesn't call them until asked: what importing one costs. */
export default function LightFixture() {
  return <LightClient />
}
