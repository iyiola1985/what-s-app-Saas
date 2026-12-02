import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center px-6">
      <p className="text-xs uppercase tracking-[0.18em] text-forest-700">404</p>
      <h1 className="mt-3 font-display text-5xl text-forest-950">That page is not part of Chatflow.</h1>
      <Link href="/" className="mt-6 text-sm text-forest-800">
        Back to the start
      </Link>
    </main>
  );
}
