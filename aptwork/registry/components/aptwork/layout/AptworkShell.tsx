import { Geist_Mono, Host_Grotesk } from "next/font/google";

const hostGrotesk = Host_Grotesk({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  display: "swap",
  variable: "--font-host-grotesk",
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
  variable: "--font-geist-mono",
});

/**
 * What the template's app/layout.tsx and page base give the landing page: Host Grotesk and Geist Mono, the dark ink
 * background and the soft white text. The page renders inside it, so it looks the same whatever your layout does.
 */
export function AptworkShell({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={`ap-root min-h-dvh overflow-x-clip bg-ink font-body font-normal text-fg-soft antialiased [text-rendering:optimizeLegibility] ${hostGrotesk.variable} ${geistMono.variable} ${className}`}
    >
      {children}
    </div>
  );
}
