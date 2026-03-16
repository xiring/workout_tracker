import { Dumbbell } from "lucide-react";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <div className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="w-full max-w-md">{children}</div>
      </div>
      <footer className="border-t border-stone-200/50 dark:border-stone-700/50 py-4 glass">
        <div className="flex items-center justify-center gap-2 text-sm text-fg-muted">
          <Dumbbell className="h-4 w-4 text-link" />
          <span>Workout Logger · © {new Date().getFullYear()}</span>
        </div>
      </footer>
    </div>
  );
}
