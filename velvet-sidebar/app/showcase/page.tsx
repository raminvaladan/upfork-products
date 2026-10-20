import type { Metadata } from "next";
import { Showcase } from "@/components/demo/showcase";

export const metadata: Metadata = { title: "Velvet Sidebar — showcase" };

export default function Page() {
  return (
    <Showcase
      themeSwitch
      links={[
        { href: "/", label: "In an app" },
        { href: "/rail", label: "Collapsed rail" },
      ]}
    />
  );
}
