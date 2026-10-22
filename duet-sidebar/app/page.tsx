import { DemoNav } from "@/components/demo/demo-nav";
import { InApp } from "@/components/demo/in-app";

/** The default demo: Duet in a small dark Playtide app, panel folded into the dock. */
export default function Page() {
  return (
    <InApp>
      <DemoNav current="/" />
    </InApp>
  );
}
