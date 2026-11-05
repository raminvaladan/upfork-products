import Lab from "./lab";

/** For proofs only, never shipped: the same component under the conditions the proofs need. */
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const q = await searchParams;
  return (
    <Lab
      count={Number(q.count ?? 10)}
      theme={q.theme === "light" || q.theme === "auto" ? q.theme : "dark"}
      rtl={q.rtl === "1"}
      fail={q.fail === "1"}
      broken={q.broken === undefined ? -1 : Number(q.broken)}
      long={q.long === "1"}
      section={q.section === "1"}
      noWorker={q.noworker === "1"}
    />
  );
}
