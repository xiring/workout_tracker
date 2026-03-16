import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import { ToastProvider } from "@/context/ToastContext";
import { ThemeProvider } from "@/context/ThemeContext";
import { ServiceWorkerRegistration } from "@/components/ServiceWorkerRegistration";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#5E91E2" },
    { media: "(prefers-color-scheme: dark)", color: "#5E91E2" },
  ],
};

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || "https://workoutlogger.app";

export const metadata: Metadata = {
  metadataBase: new URL(APP_URL),
  title: {
    default: "Workout Logger – Track Workouts & Progress",
    template: "%s | Workout Logger",
  },
  description:
    "Log workouts, track exercises, and monitor your fitness progress. Free workout tracker for gym, home, and outdoor training.",
  keywords: [
    "workout tracker",
    "fitness app",
    "exercise log",
    "gym tracker",
    "workout logger",
    "progress tracking",
    "fitness progress",
  ],
  authors: [{ name: "Workout Logger", url: APP_URL }],
  creator: "Workout Logger",
  openGraph: {
    title: "Workout Logger – Track Workouts & Progress",
    description:
      "Log workouts, track exercises, and monitor your fitness progress. Free workout tracker for gym, home, and outdoor training.",
    type: "website",
    siteName: "Workout Logger",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "Workout Logger – Track Workouts & Progress",
    description:
      "Log workouts, track exercises, and monitor your fitness progress.",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
    },
  },
  alternates: {
    canonical: APP_URL,
  },
  category: "fitness",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Workout Logger",
  },
  formatDetection: {
    telephone: false,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "WebApplication",
              name: "Workout Logger",
              description:
                "Log workouts, track exercises, and monitor your fitness progress.",
              url: APP_URL,
              applicationCategory: "HealthApplication",
              operatingSystem: "Web",
            }),
          }}
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){var t=localStorage.getItem("workout-app-theme");if(t==="dark"||(!t&&window.matchMedia("(prefers-color-scheme: dark)").matches))document.documentElement.classList.add("dark");else document.documentElement.classList.add("light");})();`,
          }}
        />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <ThemeProvider>
          <AuthProvider>
            <ToastProvider>
              <ServiceWorkerRegistration />
              {children}
            </ToastProvider>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
