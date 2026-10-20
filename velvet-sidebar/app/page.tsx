import { DemoNav } from "@/components/demo/demo-nav";
import { InApp } from "@/components/demo/in-app";

/** The default demo: Velvet docked in the dark Kinora app. */
export default function Page() {
  return (
    <>
      <InApp theme="dark" />
      <DemoNav current="/" />
    </>
  );
}
