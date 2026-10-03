import Link from "next/link";
import { BlackHole } from "@/components/black-hole/BlackHole";

// M1: the black hole on its own. The hero (navigation, headline, buttons) is built round it in M3.
export default function Home() {
  return (
    <main className="fixed inset-0">
      <BlackHole className="absolute inset-0" />
      <Link
        href="/compare"
        className="absolute right-5 bottom-5 rounded-full border border-white/15 bg-black/40 px-4 py-2 text-[13px] text-white/75 backdrop-blur-md transition-colors hover:text-white"
      >
        Compare with the reference →
      </Link>
    </main>
  );
}
