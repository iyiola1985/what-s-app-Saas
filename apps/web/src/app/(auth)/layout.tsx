import Link from "next/link";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-5 py-16">
      <Link href="/" className="font-display text-3xl text-forest-900">
        Chatflow
      </Link>
      <div className="mt-8 rounded-3xl border border-line bg-card p-6">{children}</div>
    </main>
  );
}
