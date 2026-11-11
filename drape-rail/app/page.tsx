import Store from "@/registry/demos/default";
import InAPage from "@/registry/demos/in-a-page";
import SmallRail from "@/registry/demos/small-rail";

// The demo app, for review: the full store by default, and the other demos and the evening room by query.
//   /                 the Ellund store, day      /?theme=dark     the store, evening
//   /?demo=section    Hangline in a plain page   /?demo=small     eight pieces, no tray
//   /?dir=rtl         the store right to left, with Persian words and prices
//   /?look=a|b|c      the three looks for Ramin's pick (polish): a Gallery (the default), b Chalk, c Clay; combines
//                     with theme, demo and dir
export default async function Page({ searchParams }: { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }) {
  const q = await searchParams;
  const theme = q.theme === "dark" ? "dark" : q.theme === "auto" ? "auto" : "light";
  const look = q.look === "b" ? "b" : q.look === "c" ? "c" : "a";
  if (q.demo === "section") return <InAPage theme={theme} look={look} />;
  if (q.demo === "small") return <SmallRail theme={theme} look={look} />;
  return <Store theme={theme} rtl={q.dir === "rtl"} look={look} />;
}
