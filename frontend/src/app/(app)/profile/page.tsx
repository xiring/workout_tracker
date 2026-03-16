"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useRef } from "react";
import { User, Loader2, Settings, Camera, Target, Download } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { api, getProfilePhotoUrl } from "@/lib/api";
import { getGoals, saveGoals, clearGoals } from "@/lib/goals";
import { getValidationError, profileUpdateSchema } from "@/lib/validations";

export default function ProfilePage() {
  const { user, token, refreshUser } = useAuth();
  const { addToast } = useToast();
  const [email, setEmail] = useState(user?.email ?? "");
  const [name, setName] = useState(user?.name ?? "");
  const [profilePhotoUrl, setProfilePhotoUrl] = useState(user?.profile_photo_url ?? "");
  const [weightKg, setWeightKg] = useState(user?.weight_kg != null ? String(user.weight_kg) : "");
  const [heightFt, setHeightFt] = useState("");
  const [heightIn, setHeightIn] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState(user?.date_of_birth ?? "");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [goalsWorkoutsPerWeek, setGoalsWorkoutsPerWeek] = useState<string>("");
  const [goalsTargetWeight, setGoalsTargetWeight] = useState<string>("");
  const [exporting, setExporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const g = getGoals();
    setGoalsWorkoutsPerWeek(g.workouts_per_week != null ? String(g.workouts_per_week) : "");
    setGoalsTargetWeight(g.target_weight_kg != null ? String(g.target_weight_kg) : "");
  }, []);

  function cmToFtIn(cm: number): { ft: number; in: number } {
    const totalInches = cm / 2.54;
    const ft = Math.floor(totalInches / 12);
    const in_ = Math.round(totalInches - ft * 12);
    return { ft, in: in_ };
  }
  function ftInToCm(ft: number, in_: number): number {
    return Math.round((ft * 12 + in_) * 2.54);
  }

  function calculateBMI(weightKg: number, heightCm: number): number | null {
    if (weightKg <= 0 || heightCm <= 0) return null;
    const heightM = heightCm / 100;
    return Math.round((weightKg / (heightM * heightM)) * 10) / 10;
  }

  function getAge(dateOfBirth: string | null | undefined): number | null {
    if (!dateOfBirth) return null;
    const dob = new Date(dateOfBirth);
    const today = new Date();
    let age = today.getFullYear() - dob.getFullYear();
    const m = today.getMonth() - dob.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) age--;
    return age >= 0 ? age : null;
  }

  function bmiCategory(bmi: number, age: number | null): string {
    if (age != null && age < 18) {
      return "Use pediatric BMI charts for under 18";
    }
    if (age != null && age >= 65) {
      if (bmi < 23) return "Underweight";
      if (bmi < 27) return "Normal (65+)";
      if (bmi < 30) return "Overweight (65+)";
      return "Obese";
    }
    if (bmi < 18.5) return "Underweight";
    if (bmi < 25) return "Normal";
    if (bmi < 30) return "Overweight";
    return "Obese";
  }

  const weightNum = weightKg ? parseFloat(weightKg) : null;
  const heightCmNum =
    heightFt !== "" || heightIn !== ""
      ? ftInToCm(parseInt(heightFt || "0", 10), parseInt(heightIn || "0", 10))
      : null;
  const age = getAge(dateOfBirth);
  const bmi =
    weightNum != null &&
    weightNum > 0 &&
    heightCmNum != null &&
    heightCmNum > 0
      ? calculateBMI(weightNum, heightCmNum)
      : null;

  useEffect(() => {
    if (user) {
      setEmail(user.email ?? "");
      setName(user.name ?? "");
      setProfilePhotoUrl(user.profile_photo_url ?? "");
      setWeightKg(user.weight_kg != null ? String(user.weight_kg) : "");
      if (user.height_cm != null) {
        const { ft, in: in_ } = cmToFtIn(user.height_cm);
        setHeightFt(String(ft));
        setHeightIn(String(in_));
      } else {
        setHeightFt("");
        setHeightIn("");
      }
      setDateOfBirth(user.date_of_birth ?? "");
    }
  }, [user]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setError("");
    setSuccess("");
    const w = weightKg === "" ? null : (weightKg ? parseFloat(weightKg) : undefined);
    const ft = heightFt ? parseInt(heightFt, 10) : 0;
    const in_ = heightIn ? parseInt(heightIn, 10) : 0;
    const h = heightFt !== "" || heightIn !== "" ? ftInToCm(ft, in_) : null;
    const payload = {
      email: email || undefined,
      name: name || null,
      weight_kg: w,
      height_cm: h,
      date_of_birth: dateOfBirth || null,
      password: password || undefined,
    };
    const parsed = profileUpdateSchema.safeParse(payload);
    if (!parsed.success) {
      setError(getValidationError(parsed.error));
      return;
    }
    if (password && password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }
    const data: Parameters<typeof api.updateProfile>[1] = {};
    if (parsed.data.email && parsed.data.email !== user?.email) data.email = parsed.data.email;
    if (parsed.data.name !== (user?.name ?? "")) data.name = parsed.data.name ?? null;
    if (parsed.data.weight_kg !== undefined && parsed.data.weight_kg !== user?.weight_kg) data.weight_kg = parsed.data.weight_kg;
    if (parsed.data.height_cm !== undefined && parsed.data.height_cm !== user?.height_cm) data.height_cm = parsed.data.height_cm;
    if (parsed.data.date_of_birth !== (user?.date_of_birth ?? "")) data.date_of_birth = parsed.data.date_of_birth ?? null;
    if (parsed.data.password) data.password = parsed.data.password;
    if (Object.keys(data).length === 0) {
      setError("No changes to save");
      return;
    }
    setLoading(true);
    try {
      await api.updateProfile(token, data);
      await refreshUser();
      setSuccess("Profile updated successfully.");
      addToast("Profile updated successfully.", "success");
      setPassword("");
      setConfirmPassword("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update");
    } finally {
      setLoading(false);
    }
  }

  async function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !token) return;
    if (!file.type.startsWith("image/")) {
      setError("Please select an image (JPEG, PNG, GIF, or WebP)");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Image must be under 5MB");
      return;
    }
    setError("");
    setUploading(true);
    try {
      const { url } = await api.uploadProfilePhoto(token, file);
      setProfilePhotoUrl(url);
      await refreshUser();
      setSuccess("Profile photo updated.");
      addToast("Profile photo updated.", "success");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  return (
    <div>
      <div className="mb-8 flex items-center gap-3">
        <div className="relative group">
          <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-accent-muted">
            {profilePhotoUrl ? (
              <Image
                src={getProfilePhotoUrl(profilePhotoUrl)}
                alt=""
                fill
                className="object-cover"
                unoptimized
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center">
                <User className="h-7 w-7 text-accent-muted" />
              </div>
            )}
          </div>
          <label className="absolute inset-0 flex cursor-pointer items-center justify-center rounded-xl bg-black/40 opacity-0 transition group-hover:opacity-100">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/gif,image/webp"
              onChange={handlePhotoUpload}
              disabled={uploading}
              className="sr-only"
            />
            {uploading ? (
              <Loader2 className="h-6 w-6 animate-spin text-white" />
            ) : (
              <Camera className="h-6 w-6 text-white" />
            )}
          </label>
        </div>
        <div>
          <h1 className="text-2xl font-bold text-fg">
            {name || "Profile & Settings"}
          </h1>
          <p className="text-sm text-fg-subtle">Manage your account</p>
        </div>
      </div>

      <div className="space-y-8">
        <div className="rounded-xl p-6 glass">
          <h2 className="mb-6 flex items-center gap-2 font-semibold text-fg-muted">
            <Settings className="h-5 w-5" />
            Account settings
          </h2>
          <form onSubmit={handleSubmit} className="max-w-md space-y-4">
          {error && (
            <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
              {error}
            </div>
          )}
          {success && (
            <div className="rounded-lg bg-green-50 p-3 text-sm text-green-700">
              {success}
            </div>
          )}
          <div>
            <label className="mb-1 block text-sm font-medium text-fg-muted">
              Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              className="w-full rounded-lg border border-default px-4 py-2 text-fg placeholder:text-fg-subtle focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-fg-muted">
              Profile photo
            </label>
            <div className="flex flex-wrap items-center gap-4">
              <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-default bg-stone-50 px-4 py-2 text-sm text-fg-muted transition hover:bg-stone-100">
                <Camera className="h-4 w-4" />
                {uploading ? "Uploading…" : "Upload photo"}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/gif,image/webp"
                  onChange={handlePhotoUpload}
                  disabled={uploading}
                  className="sr-only"
                />
              </label>
              {profilePhotoUrl && (
                <button
                  type="button"
                  onClick={async () => {
                    if (!token) return;
                    setError("");
                    try {
                      await api.updateProfile(token, { profile_photo_url: null });
                      setProfilePhotoUrl("");
                      await refreshUser();
                      setSuccess("Photo removed.");
                      addToast("Photo removed.", "success");
                    } catch (err) {
                      setError(err instanceof Error ? err.message : "Failed to remove");
                    }
                  }}
                  className="text-sm text-fg-subtle underline hover:text-fg-muted"
                >
                  Remove photo
                </button>
              )}
              <span className="text-xs text-fg-subtle">JPEG, PNG, GIF, WebP. Max 5MB.</span>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-fg-muted">
                Weight (kg)
              </label>
              <input
                type="number"
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                placeholder="70"
                min={0}
                step={0.1}
                className="w-full rounded-lg border border-default px-4 py-2 text-fg placeholder:text-fg-subtle focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-fg-muted">
                Height
              </label>
              <div className="flex gap-2">
                <div className="flex flex-1 items-center gap-1">
                  <input
                    type="number"
                    value={heightFt}
                    onChange={(e) => setHeightFt(e.target.value)}
                    placeholder="5"
                    min={0}
                    max={8}
                    className="w-full rounded-lg border border-default px-4 py-2 text-fg placeholder:text-fg-subtle focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
                  />
                  <span className="text-sm text-fg-subtle">ft</span>
                </div>
                <div className="flex flex-1 items-center gap-1">
                  <input
                    type="number"
                    value={heightIn}
                    onChange={(e) => setHeightIn(e.target.value)}
                    placeholder="10"
                    min={0}
                    max={11}
                    className="w-full rounded-lg border border-default px-4 py-2 text-fg placeholder:text-fg-subtle focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
                  />
                  <span className="text-sm text-fg-subtle">in</span>
                </div>
              </div>
            </div>
          </div>
          {bmi != null && (
            <div className="rounded-lg border border-stone-200 bg-stone-50 px-4 py-3">
              <p className="text-sm font-medium text-fg-muted">
                BMI {age != null && `(age ${age})`}
              </p>
              <p className="text-xl font-bold text-fg">
                {bmi} <span className="text-base font-normal text-fg-muted">· {bmiCategory(bmi, age)}</span>
              </p>
            </div>
          )}
          <div>
            <label className="mb-1 block text-sm font-medium text-fg-muted">
              Date of birth
            </label>
            <input
              type="date"
              value={dateOfBirth}
              onChange={(e) => setDateOfBirth(e.target.value)}
              className="w-full rounded-lg border border-default px-4 py-2 text-fg focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-fg-muted">
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full rounded-lg border border-default px-4 py-2 text-fg focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-fg-muted">
              New password (leave blank to keep current)
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              minLength={6}
              className="w-full rounded-lg border border-default px-4 py-2 text-fg placeholder:text-fg-subtle focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-fg-muted">
              Confirm new password
            </label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-lg border border-default px-4 py-2 text-fg placeholder:text-fg-subtle focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="flex items-center gap-2 rounded-lg bg-accent px-6 py-2 font-medium text-white transition hover:opacity-90 disabled:opacity-50"
          >
            {loading ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              "Save changes"
            )}
          </button>
        </form>
        </div>

        <div id="goals" className="rounded-xl p-6 glass">
          <h2 className="mb-2 flex items-center gap-2 text-lg font-semibold text-fg">
            <Target className="h-5 w-5" />
            Goals
          </h2>
          <p className="mb-4 text-sm text-fg-muted">
            Set targets to track your progress. Goals are stored locally in your browser.
          </p>
          <div className="flex flex-wrap items-end gap-6">
            <div>
              <label className="mb-1 block text-sm font-medium text-fg-muted">
                Workouts per week
              </label>
              <input
                type="number"
                min={1}
                max={14}
                value={goalsWorkoutsPerWeek}
                onChange={(e) => setGoalsWorkoutsPerWeek(e.target.value)}
                placeholder="e.g. 3"
                className="w-28 rounded-lg border border-default px-4 py-2 text-fg"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-fg-muted">
                Target weight (kg)
              </label>
              <input
                type="number"
                min={1}
                step={0.5}
                value={goalsTargetWeight}
                onChange={(e) => setGoalsTargetWeight(e.target.value)}
                placeholder="e.g. 80"
                className="w-28 rounded-lg border border-default px-4 py-2 text-fg"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  const workouts = goalsWorkoutsPerWeek ? parseInt(goalsWorkoutsPerWeek, 10) : undefined;
                  const weight = goalsTargetWeight ? parseFloat(goalsTargetWeight) : undefined;
                  if ((workouts != null && workouts >= 1 && workouts <= 14) || (weight != null && weight > 0)) {
                    saveGoals({
                      workouts_per_week: workouts ?? undefined,
                      target_weight_kg: weight ?? undefined,
                    });
                    addToast("Goals saved.", "success");
                  }
                }}
                className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white transition hover:opacity-90"
              >
                Save goals
              </button>
              {(goalsWorkoutsPerWeek || goalsTargetWeight) && (
                <button
                  type="button"
                  onClick={() => {
                    clearGoals();
                    setGoalsWorkoutsPerWeek("");
                    setGoalsTargetWeight("");
                    addToast("Goals cleared.", "success");
                  }}
                  className="rounded-lg border border-default px-4 py-2 text-sm font-medium text-fg-muted transition hover:bg-muted"
                >
                  Clear goals
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="rounded-xl p-6 glass">
          <h2 className="mb-2 flex items-center gap-2 text-lg font-semibold text-fg">
            <Download className="h-5 w-5" />
            Export data
          </h2>
          <p className="mb-4 text-sm text-fg-muted">
            Download all your workouts and exercises as JSON for backup or use in other apps.
          </p>
          <button
            type="button"
            onClick={async () => {
              if (!token) return;
              setExporting(true);
              setError("");
              try {
                const blob = await api.exportWorkoutData(token);
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = "workout_export.json";
                a.click();
                URL.revokeObjectURL(url);
                addToast("Export downloaded.", "success");
              } catch (err) {
                setError(err instanceof Error ? err.message : "Export failed");
                addToast(err instanceof Error ? err.message : "Export failed", "error");
              } finally {
                setExporting(false);
              }
            }}
            disabled={exporting}
            aria-label={exporting ? "Exporting data" : "Download workout data as JSON"}
            className="flex items-center gap-2 rounded-lg border border-default px-4 py-2 text-sm font-medium text-fg transition hover:bg-muted disabled:opacity-50"
          >
            {exporting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            {exporting ? "Exporting…" : "Download export"}
          </button>
        </div>
      </div>
    </div>
  );
}
