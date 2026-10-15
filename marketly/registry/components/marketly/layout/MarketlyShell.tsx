import { Plus_Jakarta_Sans } from "next/font/google";
import { Footer } from "./Footer";
import { Header } from "./Header";
import type { SearchData } from "./SearchDialog";
import { ThemeProvider } from "./ThemeProvider";

/** Marketly's display face (headlines, prices): the pages load it themselves, so they bring it into any layout. */
const display = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

/**
 * What the template's app/layout.tsx gives every Marketly page: the light and dark themes, the sticky header (its search
 * fed with `searchData`, from getSearchData() in lib/marketly/api.ts), the footer, and Marketly's type and colours
 * (the Styles). Every page in app/ renders inside it, so the pages look the same whatever your own layout does.
 */
export function MarketlyShell({ searchData, children, className = "" }: { searchData: SearchData; children: React.ReactNode; className?: string }) {
  return (
    <ThemeProvider>
      <div
        className={`mk-root flex min-h-svh flex-col bg-page font-body text-body text-fg-primary antialiased [text-rendering:optimizeLegibility] ${display.variable} ${className}`}
      >
        <Header searchData={searchData} />
        <main className="flex-1">{children}</main>
        <Footer />
      </div>
    </ThemeProvider>
  );
}
