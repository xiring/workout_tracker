"use client";

import { useEffect, useState } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { Ruler, Plus, Trash2, Loader2, Pencil } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { EmptyState } from "@/components/EmptyState";
import { Skeleton } from "@/components/Skeleton";
import { api, type BodyMeasurement } from "@/lib/api";
import { hapticLight } from "@/lib/haptic";

const CHART_COLOR = "#5E91E2";

const FIELDS = [
  { key: "weight_kg", label: "Weight (kg)", unit: "kg" },
  { key: "waist_cm", label: "Waist (cm)", unit: "cm" },
  { key: "chest_cm", label: "Chest (cm)", unit: "cm" },
  { key: "hip_cm", label: "Hip (cm)", unit: "cm" },
  { key: "neck_cm", label: "Neck (cm)", unit: "cm" },
  { key: "bicep_cm", label: "Bicep (cm)", unit: "cm" },
  { key: "thigh_cm", label: "Thigh (cm)", unit: "cm" },
  { key: "body_fat_percent", label: "Body fat %", unit: "%" },
] as const;

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function MeasurementsPage() {
  const { token } = useAuth();
  const { addToast } = useToast();
  const [measurements, setMeasurements] = useState<BodyMeasurement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!token) return;
    api
      .getMeasurements(token, { limit: 100 })
      .then(setMeasurements)
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load"))
      .finally(() => setLoading(false));
  }, [token]);

  function refresh() {
    if (!token) return;
    api.getMeasurements(token, { limit: 100 }).then(setMeasurements);
  }

  if (loading) {
    return (
      <div className="space-y-8">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-lg bg-red-50 p-4 text-red-700 dark:bg-red-950/50 dark:text-red-400">
        {error}
      </div>
    );
  }

  return (
    <div>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-fg">Body Measurements</h1>
        <button
          type="button"
          onClick={() => {
            setEditingId(null);
            setFormOpen(true);
          }}
          className="flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white transition hover:opacity-90"
        >
          <Plus className="h-4 w-4" />
          Add
        </button>
      </div>

      {measurements.length === 0 ? (
        <EmptyState
          icon={Ruler}
          title="No measurements yet"
          description="Track your weight, waist, and other body measurements over time. Add your first entry to get started."
          action={{
            label: "Add measurement",
            onClick: () => setFormOpen(true),
          }}
        />
      ) : (
        <div className="space-y-8">
          {/* Weight chart */}
          {measurements.some((m) => m.weight_kg != null) && (
            <div className="rounded-xl p-6 glass">
              <h2 className="mb-4 font-semibold text-fg">Weight over time</h2>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={[...measurements].reverse().map((m) => ({
                      date: formatDate(m.measured_at),
                      weight: m.weight_kg ?? null,
                      full: m.measured_at,
                    }))}
                    margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" opacity={0.5} />
                    <XAxis
                      dataKey="date"
                      tick={{ fontSize: 11, fill: "var(--color-fg-subtle)" }}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: "var(--color-fg-subtle)" }}
                      tickLine={false}
                      axisLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "var(--color-surface-elevated)",
                        border: "1px solid var(--color-border)",
                        borderRadius: "8px",
                      }}
                      formatter={(value: unknown) => [`${value} kg`, "Weight"]}
                    />
                    <Line
                      type="monotone"
                      dataKey="weight"
                      stroke={CHART_COLOR}
                      strokeWidth={2}
                      dot={{ fill: CHART_COLOR, r: 3 }}
                      connectNulls
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Recent entries */}
          <div className="rounded-xl p-6 glass">
            <h2 className="mb-4 font-semibold text-fg">Recent entries</h2>
            <div className="space-y-3">
              {measurements.slice(0, 20).map((m) => (
                <div
                  key={m.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-default bg-muted p-4"
                >
                  <div>
                    <p className="font-medium text-fg">{formatDate(m.measured_at)}</p>
                    <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-fg-muted">
                      {FIELDS.map(({ key, label, unit }) => {
                        const v = m[key as keyof BodyMeasurement];
                        if (v == null) return null;
                        return (
                          <span key={key}>
                            {label}: {v}
                            {unit}
                          </span>
                        );
                      })}
                      {m.notes && <span className="italic">{m.notes}</span>}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(m.id);
                        setFormOpen(true);
                      }}
                      className="rounded p-2 text-fg-muted hover:bg-muted hover:text-fg"
                      aria-label="Edit"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        if (!token || !confirm("Delete this measurement?")) return;
                        try {
                          await api.deleteMeasurement(token, m.id);
                          hapticLight();
                          addToast("Measurement deleted.", "success");
                          refresh();
                        } catch (e) {
                          addToast(e instanceof Error ? e.message : "Failed to delete", "error");
                        }
                      }}
                      className="rounded p-2 text-fg-muted hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/30"
                      aria-label="Delete"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {formOpen && (
        <MeasurementForm
          token={token}
          measurements={measurements}
          editingId={editingId}
          saving={saving}
          onClose={() => {
            setFormOpen(false);
            setEditingId(null);
          }}
          onSaved={() => {
            setSaving(false);
            addToast("Measurement saved.", "success");
            refresh();
            setFormOpen(false);
            setEditingId(null);
          }}
          onError={(msg) => {
            setSaving(false);
            addToast(msg, "error");
          }}
          setSaving={setSaving}
        />
      )}
    </div>
  );
}

function MeasurementForm({
  token,
  measurements,
  editingId,
  saving,
  onClose,
  onSaved,
  onError,
  setSaving,
}: {
  token: string | null;
  measurements: BodyMeasurement[];
  editingId: number | null;
  saving: boolean;
  onClose: () => void;
  onSaved: () => void;
  onError: (msg: string) => void;
  setSaving: (v: boolean) => void;
}) {
  const existing = editingId ? measurements.find((m) => m.id === editingId) : null;
  const [measuredAt, setMeasuredAt] = useState(
    () =>
      existing?.measured_at?.slice(0, 10) ??
      new Date().toISOString().slice(0, 10)
  );
  const [weight, setWeight] = useState(String(existing?.weight_kg ?? ""));
  const [waist, setWaist] = useState(String(existing?.waist_cm ?? ""));
  const [chest, setChest] = useState(String(existing?.chest_cm ?? ""));
  const [hip, setHip] = useState(String(existing?.hip_cm ?? ""));
  const [neck, setNeck] = useState(String(existing?.neck_cm ?? ""));
  const [bicep, setBicep] = useState(String(existing?.bicep_cm ?? ""));
  const [thigh, setThigh] = useState(String(existing?.thigh_cm ?? ""));
  const [bodyFat, setBodyFat] = useState(String(existing?.body_fat_percent ?? ""));
  const [notes, setNotes] = useState(String(existing?.notes ?? ""));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    const parse = (v: string) => {
      const n = parseFloat(v);
      return v.trim() && !Number.isNaN(n) ? n : null;
    };
    const w = parse(weight);
    const wa = parse(waist);
    const c = parse(chest);
    const h = parse(hip);
    const n = parse(neck);
    const b = parse(bicep);
    const t = parse(thigh);
    const bf = parse(bodyFat);
    if (!w && !wa && !c && !h && !n && !b && !t && !bf && !notes.trim()) {
      onError("Add at least one measurement");
      return;
    }
    setSaving(true);
    try {
      if (editingId) {
        await api.updateMeasurement(token, editingId, {
          measured_at: measuredAt,
          weight_kg: w,
          waist_cm: wa,
          chest_cm: c,
          hip_cm: h,
          neck_cm: n,
          bicep_cm: b,
          thigh_cm: t,
          body_fat_percent: bf,
          notes: notes.trim() || null,
        });
      } else {
        await api.createMeasurement(token, {
          measured_at: measuredAt,
          weight_kg: w,
          waist_cm: wa,
          chest_cm: c,
          hip_cm: h,
          neck_cm: n,
          bicep_cm: b,
          thigh_cm: t,
          body_fat_percent: bf,
          notes: notes.trim() || null,
        });
      }
      hapticLight();
      onSaved();
    } catch (err) {
      onError(err instanceof Error ? err.message : "Failed to save");
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Add measurement"
    >
      <div
        className="w-full max-w-md rounded-xl bg-[var(--color-surface-elevated)] p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="mb-4 text-lg font-semibold text-fg">
          {editingId ? "Edit measurement" : "Add measurement"}
        </h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm text-fg-muted">Date</label>
            <input
              type="date"
              value={measuredAt}
              onChange={(e) => setMeasuredAt(e.target.value)}
              required
              className="w-full rounded-lg border border-default px-4 py-2 text-fg"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            {[
              { label: "Weight (kg)", value: weight, set: setWeight },
              { label: "Waist (cm)", value: waist, set: setWaist },
              { label: "Chest (cm)", value: chest, set: setChest },
              { label: "Hip (cm)", value: hip, set: setHip },
              { label: "Neck (cm)", value: neck, set: setNeck },
              { label: "Bicep (cm)", value: bicep, set: setBicep },
              { label: "Thigh (cm)", value: thigh, set: setThigh },
              { label: "Body fat %", value: bodyFat, set: setBodyFat },
            ].map(({ label, value, set }) => (
              <div key={label}>
                <label className="mb-1 block text-sm text-fg-muted">{label}</label>
                <input
                  type="number"
                  min={0}
                  step={0.1}
                  value={value}
                  onChange={(e) => set(e.target.value)}
                  placeholder="—"
                  className="w-full rounded-lg border border-default px-4 py-2 text-fg placeholder:text-fg-subtle"
                />
              </div>
            ))}
          </div>
          <div>
            <label className="mb-1 block text-sm text-fg-muted">Notes</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional"
              className="w-full rounded-lg border border-default px-4 py-2 text-fg placeholder:text-fg-subtle"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={saving}
              className="flex-1 rounded-lg bg-accent px-4 py-2 font-medium text-white transition hover:opacity-90 disabled:opacity-50"
            >
              {saving ? <Loader2 className="mx-auto h-5 w-5 animate-spin" /> : "Save"}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-default px-4 py-2 font-medium text-fg-muted transition hover:bg-muted"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
