import { DemoNav } from "@/components/demo/demo-nav";
import { Showcase } from "@/components/demo/showcase";

/** The reference composition: the dock alone on the crimson bloom, with a dock of options. */
export default function Page() {
  return (
    <Showcase>
      <DemoNav current="/showcase" />
    </Showcase>
  );
}
