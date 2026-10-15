import Link from "next/link";

export default function RootNotFound() {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", display: "grid", placeItems: "center", minHeight: "100vh", margin: 0, background: "#FAF7F2", color: "#1F1A16" }}>
        <main style={{ textAlign: "center" }}>
          <h1 style={{ fontSize: 28, margin: "0 0 8px" }}>This dish isn&apos;t on the menu</h1>
          <p style={{ color: "#6E6258", margin: "0 0 20px" }}>The page you asked for doesn&apos;t exist.</p>
          <Link href="/en" style={{ color: "#94590A", fontWeight: 600 }}>
            Back to Sofreh
          </Link>
        </main>
      </body>
    </html>
  );
}
