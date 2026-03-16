"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import Image from "next/image";
import { ChevronDown, Dumbbell, LayoutDashboard, LogOut, List, Calendar, User, TrendingUp, Plus, Moon, Sun, Ruler, WifiOff } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { getProfilePhotoUrl } from "@/lib/api";
import { InstallPrompt } from "@/components/InstallPrompt";
import { OfflineSync } from "@/components/OfflineSync";
import { VerifyEmailBanner } from "@/components/VerifyEmailBanner";

export default function AppShell({ children }: { children: React.ReactNode }) {
  const { user, token, loading, logout } = useAuth();
  const { resolvedTheme, setTheme } = useTheme();
  const router = useRouter();
  const pathname = usePathname();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [online, setOnline] = useState(true);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setOnline(navigator.onLine);
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  useEffect(() => {
    if (!loading && !token) {
      router.push("/login");
    }
  }, [loading, token, router]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener("click", handleClickOutside);
    return () => document.removeEventListener("click", handleClickOutside);
  }, []);

  if (loading || !token) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-accent border-t-transparent" />
      </div>
    );
  }

  const nav = [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/workouts", label: "Workouts", icon: Calendar },
    { href: "/exercises", label: "Exercises", icon: List },
    { href: "/progress", label: "Progress", icon: TrendingUp },
    { href: "/measurements", label: "Measurements", icon: Ruler },
    { href: "/profile", label: "Profile", icon: User },
  ];

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-default glass">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-4 px-4 py-3 sm:py-4">
          <Link href="/dashboard" className="flex min-w-0 shrink items-center gap-2">
            <Dumbbell className="h-6 w-6 shrink-0 text-link sm:h-7 sm:w-7" aria-hidden />
            <span className="truncate text-lg font-bold text-fg sm:text-xl">Workout Logger</span>
          </Link>
          <div className="flex shrink-0 items-center gap-2 sm:gap-4">
            <nav className="hidden items-center gap-2 md:flex">
              {nav.map(({ href, label, icon: Icon }) => (
                <Link
                  key={href}
                  href={href}
                  className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition ${
                    pathname === href || (href !== "/" && pathname.startsWith(href + "/"))
                      ? "bg-accent-muted text-accent-muted"
                      : "text-fg-muted hover:bg-muted hover:text-fg"
                  }`}
                  aria-current={pathname === href || (href !== "/" && pathname.startsWith(href + "/")) ? "page" : undefined}
                >
                  <Icon className="h-4 w-4" aria-hidden />
                  {label}
                </Link>
              ))}
            </nav>
            <div className="relative" ref={dropdownRef}>
              <button
                onClick={() => setDropdownOpen((o) => !o)}
                className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm text-fg-muted hover:bg-muted hover:text-fg sm:px-3"
                aria-label="Open account menu"
                aria-expanded={dropdownOpen}
                aria-haspopup="menu"
              >
                <div className="relative h-8 w-8 shrink-0 overflow-hidden rounded-full bg-accent-muted">
                  {user?.profile_photo_url ? (
                    <Image
                      src={getProfilePhotoUrl(user.profile_photo_url)}
                      alt=""
                      fill
                      className="object-cover"
                      unoptimized
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center">
                      <User className="h-4 w-4 text-accent-muted" />
                    </div>
                  )}
                </div>
                <span className="hidden max-w-[120px] truncate sm:block">
                  {user?.name || user?.email}
                </span>
                <ChevronDown className={`hidden shrink-0 transition sm:block ${dropdownOpen ? "rotate-180" : ""} h-4 w-4`} />
              </button>
              {dropdownOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-full z-50 mt-1 min-w-[200px] rounded-xl border border-default py-1 glass"
                  aria-label="Account menu"
                >
                  <div className="border-b border-default px-4 py-3">
                    {user?.name && (
                      <p className="text-sm font-medium text-fg">{user.name}</p>
                    )}
                    <p className="text-sm text-fg-muted">{user?.email}</p>
                  </div>
                  <Link
                    href="/profile"
                    onClick={() => setDropdownOpen(false)}
                    className="flex w-full items-center gap-2 px-4 py-2 text-sm text-fg-muted hover:bg-muted hover:text-fg"
                  >
                    <User className="h-4 w-4" />
                    Profile & Settings
                  </Link>
                  <button
                    onClick={() => {
                      setDropdownOpen(false);
                      setTheme(resolvedTheme === "dark" ? "light" : "dark");
                    }}
                    className="flex w-full items-center gap-2 px-4 py-2 text-sm text-fg-muted hover:bg-muted hover:text-fg"
                  >
                    {resolvedTheme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                    {resolvedTheme === "dark" ? "Light mode" : "Dark mode"}
                  </button>
                  <button
                    onClick={() => {
                      setDropdownOpen(false);
                      logout();
                    }}
                    className="flex w-full items-center gap-2 px-4 py-2 text-sm text-fg-muted hover:bg-muted hover:text-fg"
                  >
                    <LogOut className="h-4 w-4" />
                    Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>
      <main className="flex-1 mx-auto w-full max-w-4xl px-4 py-6 pb-24 sm:py-8 sm:pb-8">{children}</main>

      <OfflineSync />
      {user && !user.email_verified && token && (
        <VerifyEmailBanner token={token} />
      )}
      {!online && (
        <div className="fixed bottom-24 left-4 right-4 z-40 flex items-center gap-2 rounded-lg border border-amber-500/50 bg-amber-500/10 px-4 py-2 text-sm text-amber-700 dark:text-amber-400 sm:bottom-20 sm:left-auto sm:right-20">
          <WifiOff className="h-4 w-4 shrink-0" aria-hidden />
          <span>You&apos;re offline. Viewing cached data.</span>
        </div>
      )}
      <InstallPrompt />
      {pathname !== "/log" && (
        <Link
          href="/log"
          className="fixed bottom-20 right-4 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-accent text-white shadow-lg transition hover:scale-105 hover:opacity-90 sm:bottom-6 sm:right-6"
          aria-label="Log workout"
        >
          <Plus className="h-7 w-7" />
        </Link>
      )}

      <nav className="fixed bottom-0 left-0 right-0 z-40 flex items-center justify-around border-t border-default bg-[var(--color-surface-elevated)]/95 px-2 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur-md md:hidden" aria-label="Main navigation">
        {nav.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className={`flex min-w-[56px] flex-col items-center gap-0.5 rounded-lg px-3 py-2 text-xs font-medium transition ${
              pathname === href || (href !== "/" && pathname.startsWith(href + "/"))
                ? "text-link"
                : "text-fg-muted"
            }`}
            aria-current={pathname === href || (href !== "/" && pathname.startsWith(href + "/")) ? "page" : undefined}
          >
            <Icon className="h-5 w-5" aria-hidden />
            <span className="truncate max-w-[64px]">{label}</span>
          </Link>
        ))}
      </nav>

      <footer className="mt-auto hidden border-t border-default glass md:block">
        <div className="mx-auto max-w-4xl px-4 py-6">
          <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
            <div className="flex items-center gap-2">
              <Dumbbell className="h-5 w-5 text-link" aria-hidden />
              <span className="font-semibold text-fg">Workout Logger</span>
            </div>
            <nav className="flex flex-wrap justify-center gap-6 text-sm text-fg-muted" aria-label="Footer navigation">
              <Link href="/dashboard" className="transition hover:text-link">Dashboard</Link>
              <Link href="/workouts" className="transition hover:text-link">Workouts</Link>
              <Link href="/exercises" className="transition hover:text-link">Exercises</Link>
              <Link href="/progress" className="transition hover:text-link">Progress</Link>
              <Link href="/measurements" className="transition hover:text-link">Measurements</Link>
            </nav>
            <p className="text-sm text-fg-subtle">© {new Date().getFullYear()} Workout Logger</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
