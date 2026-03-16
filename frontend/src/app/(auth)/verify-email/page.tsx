"use client";

import { Suspense, useState, useEffect } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Dumbbell, Loader2 } from "lucide-react";
import { api } from "@/lib/api";

function VerifyEmailForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!token) {
      setStatus("error");
      setError("Missing verification token. Use the link from your email.");
      return;
    }
    api
      .verifyEmail(token)
      .then(() => setStatus("success"))
      .catch((err) => {
        setStatus("error");
        setError(err instanceof Error ? err.message : "Invalid or expired link");
      });
  }, [token]);

  return (
    <div className="rounded-2xl p-4 glass sm:p-8">
      <div className="mb-8 flex items-center gap-2">
        <Dumbbell className="h-8 w-8 text-link" />
        <h1 className="text-2xl font-bold text-fg">Workout Logger</h1>
      </div>
      <h2 className="mb-6 text-lg font-semibold text-fg-muted">Verify email</h2>

      {status === "loading" && (
        <div className="flex items-center justify-center gap-2 py-8">
          <Loader2 className="h-6 w-6 animate-spin text-link" />
          <span>Verifying...</span>
        </div>
      )}

      {status === "success" && (
        <div className="space-y-4">
          <p className="text-fg-muted">Email verified successfully.</p>
          <Link
            href="/login"
            className="block text-center rounded-lg bg-accent px-4 py-3 font-medium text-white transition hover:opacity-90"
          >
            Sign in
          </Link>
        </div>
      )}

      {status === "error" && (
        <div className="space-y-4">
          <p className="text-red-600 dark:text-red-400">{error}</p>
          <Link
            href="/login"
            className="block text-center font-medium text-link hover:underline"
          >
            Back to sign in
          </Link>
        </div>
      )}

      <p className="mt-6 text-center text-sm text-fg-muted">
        <Link href="/login" className="font-medium text-link hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={
      <div className="rounded-2xl p-4 glass sm:p-8">
        <div className="mb-8 flex items-center gap-2">
          <Dumbbell className="h-8 w-8 text-link" />
          <h1 className="text-2xl font-bold text-fg">Workout Logger</h1>
        </div>
        <div className="flex justify-center gap-2 py-8">
          <Loader2 className="h-6 w-6 animate-spin text-link" />
          <span>Verifying...</span>
        </div>
      </div>
    }>
      <VerifyEmailForm />
    </Suspense>
  );
}
