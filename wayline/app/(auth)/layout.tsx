import Link from "next/link"
import { Wordmark } from "@/components/brand/logo"
import { BrandPanel } from "@/features/auth/brand-panel"

/** Sign-in, sign-up and account recovery: no app shell. Form on the left, the live network on the right. */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh bg-background">
      <div className="flex min-w-0 flex-1 flex-col px-4 sm:px-10">
        <header className="flex h-[72px] shrink-0 items-center">
          <Link href="/login" aria-label="Wayline — sign in" className="rounded-md">
            <Wordmark />
          </Link>
        </header>
        <main id="main" className="mx-auto flex w-full max-w-[400px] flex-1 flex-col justify-center py-8 has-[[data-wide]]:max-w-[560px]">
          {children}
        </main>
        <footer className="flex shrink-0 flex-wrap items-center justify-center gap-x-4 gap-y-1 py-6 text-[12.5px] text-muted-foreground lg:justify-start">
          <span>Wayline demo workspace</span>
          <Link href="/maintenance" className="hover:text-foreground hover:underline">
            System status
          </Link>
          <a href="mailto:support@wayline.example" className="hover:text-foreground hover:underline">
            Contact support
          </a>
        </footer>
      </div>
      <aside aria-label="Wayline network preview" className="sticky top-0 hidden h-dvh w-[48%] max-w-[860px] shrink-0 border-s lg:block">
        <BrandPanel />
      </aside>
    </div>
  )
}
