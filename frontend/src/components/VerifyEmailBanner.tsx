"use client";

import { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { api } from "@/lib/api";

export function VerifyEmailBanner({ token }: { token: string }) {
  const { refreshUser } = useAuth();
  const { addToast } = useToast();
  const [loading, setLoading] = useState(false);

  async function handleResend() {
    setLoading(true);
    try {
      await api.resendVerification(token);
      addToast("Verification email sent. Check your inbox.", "success");
      refreshUser();
    } catch (e) {
      addToast(e instanceof Error ? e.message : "Could not send. Try again in a minute.", "error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed top-16 left-4 right-4 z-40 flex items-center gap-2 rounded-lg border border-amber-500/50 bg-amber-500/10 px-4 py-2 text-sm text-amber-700 dark:text-amber-400 sm:left-auto sm:right-4 sm:max-w-md">
      <span className="flex-1">Verify your email to secure your account.</span>
      <button
        type="button"
        onClick={handleResend}
        disabled={loading}
        className="shrink-0 font-medium text-link hover:underline disabled:opacity-50"
      >
        {loading ? "Sending…" : "Resend"}
      </button>
    </div>
  );
}
