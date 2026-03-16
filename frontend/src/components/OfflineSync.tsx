"use client";

import { useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { syncPendingWrites } from "@/lib/offlineApi";

export function OfflineSync() {
  const { token } = useAuth();
  const { addToast } = useToast();

  useEffect(() => {
    const handleOfflineQueued = () => {
      addToast("Saved offline. Will sync when you're back online.", "info", 5000);
    };
    window.addEventListener("offline-queued", handleOfflineQueued);
    return () => window.removeEventListener("offline-queued", handleOfflineQueued);
  }, [addToast]);

  useEffect(() => {
    if (!token || !navigator.onLine) return;

    const handleOnline = async () => {
      const { synced, failed } = await syncPendingWrites(token);
      if (synced > 0) {
        addToast(`Synced ${synced} offline change(s).`, "success");
      }
      if (failed > 0 && synced === 0) {
        addToast("Some offline changes couldn't be synced.", "error");
      }
    };

    window.addEventListener("online", handleOnline);
    handleOnline();
    return () => window.removeEventListener("online", handleOnline);
  }, [token, addToast]);

  return null;
}
