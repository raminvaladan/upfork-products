import type { Metadata } from "next";
import { InApp } from "@/components/demo/in-app";
import { DemoNav } from "@/components/demo/demo-nav";

export const metadata: Metadata = { title: "Velvet Sidebar — collapsed rail" };

export default function Page() {
  return (
    <>
      <InApp theme="light" defaultCollapsed peekOnHover />
      <DemoNav current="/rail" />
    </>
  );
}
