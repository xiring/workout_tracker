import Link from "next/link";
import { WifiOff } from "lucide-react";

export default function OfflinePage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 p-8">
      <WifiOff className="h-16 w-16 text-fg-subtle" aria-hidden />
      <h1 className="text-2xl font-bold text-fg">You&apos;re offline</h1>
      <p className="max-w-sm text-center text-fg-muted">
        Check your connection and try again. Some features may be limited without internet.
      </p>
      <Link
        href="/dashboard"
        className="rounded-lg bg-accent px-6 py-3 font-medium text-white transition hover:opacity-90"
      >
        Try again
      </Link>
    </div>
  );
}
