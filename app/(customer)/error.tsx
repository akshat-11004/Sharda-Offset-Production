"use client";

import Link from "next/link";

export default function CustomerError({ reset }: { reset: () => void }) {
  return (
    <main className="container-shell py-20">
      <h1 className="display text-5xl">This page is temporarily unavailable.</h1>
      <p className="mt-4 text-[var(--muted)]">Try loading it again in a moment.</p>
      <div className="mt-6 flex flex-wrap gap-4">
        <button type="button" onClick={reset} className="focus-ring rounded-full bg-[var(--maroon)] px-5 py-3 font-semibold text-white">Try again</button>
        <Link href="/" className="focus-ring rounded-full border border-[var(--border)] px-5 py-3 font-semibold">Back to home</Link>
      </div>
    </main>
  );
}
