"use client";

import { Suspense, useState, useEffect } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Dumbbell, Loader2 } from "lucide-react";
import { api } from "@/lib/api";
import { getValidationError, registerSchema } from "@/lib/validations";

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (!token) setError("Missing reset token. Use the link from your email.");
  }, [token]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setError("");
    const parsed = registerSchema.pick({ password: true }).safeParse({ password });
    if (!parsed.success) {
      setError(getValidationError(parsed.error));
      return;
    }
    setLoading(true);
    try {
      await api.resetPassword(token, parsed.data.password);
      setSuccess(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid or expired reset link");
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
      <h2 className="mb-6 text-lg font-semibold text-fg-muted">Set new password</h2>

      {success ? (
        <div className="space-y-4">
          <p className="text-fg-muted">Password reset successful. You can now sign in.</p>
          <Link
            href="/login"
            className="block text-center rounded-lg bg-accent px-4 py-3 font-medium text-white transition hover:opacity-90"
          >
            Sign in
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
              New password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
              placeholder="••••••••"
              className="w-full rounded-lg border border-default px-4 py-2 text-fg placeholder:text-fg-subtle"
            />
          </div>
          <button
            type="submit"
            disabled={loading || !token}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-accent px-4 py-3 font-medium text-white transition hover:opacity-90 disabled:opacity-50"
          >
            {loading ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              "Reset password"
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

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={
      <div className="rounded-2xl p-4 glass sm:p-8">
        <div className="mb-8 flex items-center gap-2">
          <Dumbbell className="h-8 w-8 text-link" />
          <h1 className="text-2xl font-bold text-fg">Workout Logger</h1>
        </div>
        <div className="flex justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-link" />
        </div>
      </div>
    }>
      <ResetPasswordForm />
    </Suspense>
  );
}
