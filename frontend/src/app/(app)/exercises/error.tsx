"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Dumbbell, RefreshCw, Home } from "lucide-react";

export default function ExercisesError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center px-4">
      <div className="rounded-2xl p-8 text-center glass max-w-md">
        <Dumbbell className="mx-auto mb-4 h-16 w-16 text-link" />
        <h1 className="mb-2 text-xl font-bold text-fg">Exercises error</h1>
        <p className="mb-6 text-fg-muted">
          {error.message || "Failed to load exercises. Please try again."}
        </p>
        <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
          <button
            onClick={reset}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-accent px-6 py-3 font-medium text-white transition hover:opacity-90"
          >
            <RefreshCw className="h-5 w-5" />
            Try again
          </button>
          <Link
            href="/dashboard"
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-default px-6 py-3 font-medium text-fg-muted transition hover:bg-muted"
          >
            <Home className="h-5 w-5" />
            Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
