"use client";

import { useState } from "react";
import Link from "next/link";
import { Dumbbell, Loader2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { getValidationError, registerSchema } from "@/lib/validations";

export default function RegisterPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [registered, setRegistered] = useState(false);
  const { register } = useAuth();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const parsed = registerSchema.safeParse({ email, password });
    if (!parsed.success) {
      setError(getValidationError(parsed.error));
      return;
    }
    setLoading(true);
    try {
      await register(parsed.data.email, parsed.data.password);
      setRegistered(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed");
    } finally {
      setLoading(false);
    }
  }

  if (registered) {
    return (
      <div className="rounded-2xl p-4 glass sm:p-8">
        <div className="mb-8 flex items-center gap-2">
          <Dumbbell className="h-8 w-8 text-link" />
          <h1 className="text-2xl font-bold text-fg">Workout Logger</h1>
        </div>
        <h2 className="mb-6 text-lg font-semibold text-fg-muted">Check your email</h2>
        <p className="mb-6 text-fg-muted">
          We sent a verification link. Click it to verify your email, then sign in.
        </p>
        <p className="mb-4 text-sm text-fg-subtle">
          Using Mailhog? Check{" "}
          <a href="http://localhost:8025" className="text-link underline" target="_blank" rel="noopener noreferrer">
            localhost:8025
          </a>{" "}
          for captured emails.
        </p>
        <Link
          href="/login"
          className="block text-center rounded-lg bg-accent px-4 py-3 font-medium text-white transition hover:opacity-90"
        >
          Sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="rounded-2xl p-4 glass sm:p-8">
      <div className="mb-8 flex items-center gap-2">
        <Dumbbell className="h-8 w-8 text-link" />
        <h1 className="text-2xl font-bold text-fg">Workout Logger</h1>
      </div>
      <h2 className="mb-6 text-lg font-semibold text-fg-muted">Create account</h2>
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
          <label className="mb-1 block text-sm font-medium text-fg-muted">
            Password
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
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-accent px-4 py-3 font-medium text-white transition hover:opacity-90 disabled:opacity-50"
        >
          {loading ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : (
            "Sign up"
          )}
        </button>
      </form>
      <p className="mt-6 text-center text-sm text-fg-muted">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-link hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
