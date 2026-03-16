"use client";

import { useCallback, useRef, useState } from "react";

export function PullToRefresh({
  onRefresh,
  children,
}: {
  onRefresh: () => Promise<void>;
  children: React.ReactNode;
}) {
  const [pullDistance, setPullDistance] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const startY = useRef(0);
  const threshold = 80;

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    if (window.scrollY <= 5) {
      startY.current = e.touches[0].clientY;
    }
  }, []);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (window.scrollY > 5 || refreshing) return;
    const y = e.touches[0].clientY;
    const diff = y - startY.current;
    if (diff > 0) {
      setPullDistance(Math.min(diff * 0.5, 80));
    } else {
      setPullDistance(0);
    }
  }, [refreshing]);

  const handleTouchEnd = useCallback(async () => {
    if (pullDistance >= threshold && !refreshing) {
      setPullDistance(0);
      setRefreshing(true);
      try {
        await onRefresh();
      } finally {
        setRefreshing(false);
      }
    } else {
      setPullDistance(0);
    }
  }, [pullDistance, onRefresh, refreshing]);

  return (
    <div
      className="relative"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {(pullDistance > 0 || refreshing) && (
        <div
          className="flex justify-center py-2 text-sm text-fg-muted"
          style={{ height: refreshing ? 48 : pullDistance }}
          aria-live="polite"
        >
          {refreshing ? (
            <span className="animate-pulse motion-reduce:animate-none">Refreshing…</span>
          ) : (
            <span>{pullDistance >= threshold ? "Release to refresh" : "Pull to refresh"}</span>
          )}
        </div>
      )}
      {children}
    </div>
  );
}
