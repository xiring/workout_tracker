"use client";

import { useState } from "react";
import Link from "next/link";
import { Dumbbell, Loader2 } from "lucide-react";
import { api } from "@/lib/api";
import { getValidationError, loginSchema } from "@/lib/validations";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const parsed = loginSchema.pick({ email: true }).safeParse({ email });
    if (!parsed.success) {
      setError(getValidationError(parsed.error));
      return;
    }
    setLoading(true);
    try {
      await api.forgotPassword(parsed.data.email);
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rounded-2xl p-4 glass sm:p-8">
      <div className="mb-8 flex items-center gap-2">
        <Dumbbell className="h-8 w-8 text-link" />
        <h1 className="text-2xl font-bold text-fg">Workout Logger</h1>
      </div>
      <h2 className="mb-6 text-lg font-semibold text-fg-muted">Forgot password</h2>

      {sent ? (
        <div className="space-y-4">
          <p className="text-fg-muted">
            If that email exists, we sent a reset link. Check your inbox (and spam).
          </p>
          <p className="text-sm text-fg-subtle">
            Using Mailhog? Check <a href="http://localhost:8025" className="text-link underline" target="_blank" rel="noopener noreferrer">localhost:8025</a> for captured emails.
          </p>
          <Link
            href="/login"
            className="block text-center font-medium text-link hover:underline"
          >
            Back to sign in
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950/50 dark:text-red-400">
              {error}
            </div>
          )}
          <div>
            <label className="mb-1 block text-sm font-medium text-fg-muted">
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="you@example.com"
              className="w-full rounded-lg border border-default px-4 py-2 text-fg placeholder:text-fg-subtle"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-accent px-4 py-3 font-medium text-white transition hover:opacity-90 disabled:opacity-50"
          >
            {loading ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              "Send reset link"
            )}
          </button>
        </form>
      )}

      <p className="mt-6 text-center text-sm text-fg-muted">
        <Link href="/login" className="font-medium text-link hover:underline">
          Back to sign in
        </Link>
      </p>
    </div>
  );
}
