"use client";

import { useState } from "react";
import { Calculator, X } from "lucide-react";
import { getPlateCombos } from "@/lib/plateCalculator";

type Props = {
  targetWeight?: number;
  trigger?: React.ReactNode;
};

export function PlateCalculator({ targetWeight, trigger }: Props) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState(targetWeight ? String(targetWeight) : "");

  const kg = parseFloat(input) || 0;
  const combos = kg > 0 ? getPlateCombos(kg) : [];

  return (
    <>
      {trigger ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center"
          aria-label="Plate calculator"
        >
          {trigger}
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-default px-2.5 py-1.5 text-xs font-medium text-fg transition hover:bg-muted"
          aria-label="Plate calculator"
        >
          <Calculator className="h-3.5 w-3.5" />
          Plates
        </button>
      )}
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          onClick={() => setOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Plate calculator"
        >
          <div
            className="w-full max-w-sm rounded-xl bg-[var(--color-surface-elevated)] p-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-semibold text-fg">Plate calculator</h3>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded p-1 text-fg-muted hover:bg-muted hover:text-fg"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <label className="mb-2 block text-sm text-fg-muted">
              Target weight (kg)
            </label>
            <input
              type="number"
              min={20}
              step={0.5}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="e.g. 100"
              className="mb-4 w-full rounded-lg border border-default px-4 py-2 text-fg placeholder:text-fg-subtle"
              autoFocus
            />
            {combos.length > 0 && (
              <div className="space-y-2">
                {combos.map((c, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between rounded-lg border border-default bg-muted px-4 py-3"
                  >
                    <span className="text-sm text-fg">{c.display}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
