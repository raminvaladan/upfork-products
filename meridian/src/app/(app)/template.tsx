/** Route enter (§7.5): each page fades in with a 6px rise, 200ms. Reduced motion makes it instant (globals.css). */
export default function AppTemplate({ children }: Readonly<{ children: React.ReactNode }>) {
  return <div className="animate-in duration-200 ease-out fade-in-0 slide-in-from-bottom-[6px]">{children}</div>
}
