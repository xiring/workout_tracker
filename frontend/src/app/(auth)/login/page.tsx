"use client";

import { useState } from "react";
import Link from "next/link";
import { Dumbbell, Loader2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { getValidationError, loginSchema } from "@/lib/validations";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setError(getValidationError(parsed.error));
      return;
    }
    setLoading(true);
    try {
      await login(parsed.data.email, parsed.data.password);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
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
      <h2 className="mb-6 text-lg font-semibold text-fg-muted">Sign in</h2>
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
        <div>
          <div className="mb-1 flex items-center justify-between">
            <label className="text-sm font-medium text-fg-muted">Password</label>
            <Link
              href="/forgot-password"
              className="text-sm text-link hover:underline"
            >
              Forgot password?
            </Link>
          </div>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            placeholder="••••••••"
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
            "Sign in"
          )}
        </button>
      </form>
      <p className="mt-6 text-center text-sm text-fg-muted">
        Don&apos;t have an account?{" "}
        <Link href="/register" className="font-medium text-link hover:underline">
          Sign up
        </Link>
      </p>
    </div>
  );
}
