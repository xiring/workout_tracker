"use client";

import { useCallback, useRef, useState } from "react";

export function usePullToRefresh(onRefresh: () => Promise<void>) {
  const [pulling, setPulling] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const startY = useRef(0);
  const threshold = 80;

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    if (window.scrollY === 0) {
      startY.current = e.touches[0].clientY;
      setPulling(true);
    }
  }, []);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (!pulling || window.scrollY > 0) return;
    const y = e.touches[0].clientY;
    const diff = y - startY.current;
    if (diff < 0) setPulling(false);
  }, [pulling]);

  const handleTouchEnd = useCallback(async () => {
    setPulling(false);
    if (!refreshing && window.scrollY === 0) {
      setRefreshing(true);
      try {
        await onRefresh();
      } finally {
        setRefreshing(false);
      }
    }
  }, [onRefresh, refreshing]);

  return {
    pullProps: {
      onTouchStart: handleTouchStart,
      onTouchEnd: handleTouchEnd,
      onTouchMove: handleTouchMove,
    },
    refreshing,
  };
}
