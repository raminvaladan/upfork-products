import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Dynamic Carousel — an editorial carousel with its own physics",
  description:
    "Photo, video and typographic cards on a shallow 3D arc: drag 1:1, flick with weight, a loop with no seam, captions that rise on the active card and a detail view the card morphs into. Light and dark.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fafaf8" },
    { media: "(prefers-color-scheme: dark)", color: "#0b0b0c" },
  ],
};

/* Light by default; a saved choice ("light", "dark" or "system") wins. Runs before the first paint. */
const themeScript = `try{var t=localStorage.getItem("dynamic-carousel-theme")||"light",d=t==="dark"||(t==="system"&&matchMedia("(prefers-color-scheme: dark)").matches),e=document.documentElement;e.classList.toggle("dark",d);e.classList.toggle("light",!d);e.style.colorScheme=d?"dark":"light"}catch(_){document.documentElement.classList.add("light")}`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-svh antialiased">{children}</body>
    </html>
  );
}
