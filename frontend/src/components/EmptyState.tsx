import Link from "next/link";
import { LucideIcon } from "lucide-react";

type EmptyStateProps = {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: {
    label: string;
    href?: string;
    onClick?: () => void;
  };
  secondaryAction?: {
    label: string;
    href?: string;
    onClick?: () => void;
  };
  className?: string;
};

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  secondaryAction,
  className = "",
}: EmptyStateProps) {
  return (
    <div
      className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-stone-300 dark:border-stone-600 p-12 text-center glass-subtle ${className}`}
    >
      <Icon className="mb-4 h-16 w-16 text-fg-subtle" aria-hidden />
      <h2 className="mb-2 text-lg font-semibold text-fg">{title}</h2>
      <p className="mb-6 max-w-sm text-fg-muted">{description}</p>
      <div className="flex flex-wrap justify-center gap-3">
        {action &&
          (action.onClick ? (
            <button
              type="button"
              onClick={action.onClick}
              className="inline-flex items-center gap-2 rounded-lg bg-accent px-6 py-3 font-medium text-white transition hover:opacity-90"
            >
              {action.label}
            </button>
          ) : (
            <Link
              href={action.href!}
              className="inline-flex items-center gap-2 rounded-lg bg-accent px-6 py-3 font-medium text-white transition hover:opacity-90"
            >
              {action.label}
            </Link>
          ))}
        {secondaryAction &&
          (secondaryAction.onClick ? (
            <button
              type="button"
              onClick={secondaryAction.onClick}
              className="inline-flex items-center gap-2 rounded-lg border border-default px-6 py-3 font-medium text-fg-muted transition hover:bg-muted"
            >
              {secondaryAction.label}
            </button>
          ) : (
            <Link
              href={secondaryAction.href!}
              className="inline-flex items-center gap-2 rounded-lg border border-default px-6 py-3 font-medium text-fg-muted transition hover:bg-muted"
            >
              {secondaryAction.label}
            </Link>
          ))}
      </div>
    </div>
  );
}
