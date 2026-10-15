import { notFound } from "next/navigation";

/** Unknown paths under a locale end on the themed 404 instead of the bare root one. */
export default function CatchAll() {
  notFound();
}
