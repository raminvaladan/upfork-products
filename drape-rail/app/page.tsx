import Store from "@/registry/demos/default";
import InAPage from "@/registry/demos/in-a-page";
import SmallRail from "@/registry/demos/small-rail";

// The demo app, for review: the full store by default, and the other demos and the evening room by query.
//   /                 the Ellund store, day      /?theme=dark     the store, evening
//   /?demo=section    Hangline in a plain page   /?demo=small     eight pieces, no tray
//   /?dir=rtl         the store right to left, with Persian words and prices
export default async function Page({ searchParams }: { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }) {
  const q = await searchParams;
  const theme = q.theme === "dark" ? "dark" : q.theme === "auto" ? "auto" : "light";
  if (q.demo === "section") return <InAPage theme={theme} />;
  if (q.demo === "small") return <SmallRail theme={theme} />;
  return <Store theme={theme} rtl={q.dir === "rtl"} />;
}
