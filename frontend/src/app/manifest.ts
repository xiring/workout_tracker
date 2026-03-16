import type { MetadataRoute } from "next";

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || "https://workoutlogger.app";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Workout Logger",
    short_name: "Workout",
    description: "Track workouts, exercises, and fitness progress",
    start_url: "/",
    display: "standalone",
    background_color: "#F8F3AD",
    theme_color: "#5E91E2",
    orientation: "portrait",
    scope: "/",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
