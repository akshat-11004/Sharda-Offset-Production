import Link from "next/link";

export default function CustomerNotFound() {
  return (
    <main className="container-shell py-20">
      <h1 className="display text-5xl">Page unavailable</h1>
      <p className="mt-4 text-[var(--muted)]">Browse the gallery to see our current printing samples.</p>
      <Link href="/samples" className="focus-ring mt-6 inline-flex rounded-full bg-[var(--maroon)] px-5 py-3 font-semibold text-white">Browse samples</Link>
    </main>
  );
}
