"use client";

/** Local demo pages only: hop between the three demos. Rendered inside a demo, so it sits on the end opposite the sidebar. */
export function DemoNav({ current }: { current: string }) {
  const links = [
    { href: "/", label: "In an app" },
    { href: "/showcase", label: "Showcase" },
    { href: "/phone", label: "Phone" },
  ];
  return (
    <nav
      aria-label="Demos"
      className="fixed end-4 top-4 z-50 flex gap-1 rounded-full border border-white/15 bg-black/70 p-1 text-[12px] font-medium text-white shadow-[0_12px_30px_-12px_rgb(0_0_0/0.6)] backdrop-blur-xl"
    >
      {links.map((l) => (
        <a
          key={l.href}
          href={l.href}
          aria-current={l.href === current ? "page" : undefined}
          className="rounded-full px-3 py-1.5 transition-colors hover:bg-white/12 aria-[current=page]:bg-white aria-[current=page]:text-black"
        >
          {l.label}
        </a>
      ))}
    </nav>
  );
}
