import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

export type Tone = "blue" | "green" | "amber" | "red" | "slate" | "sun";

const TONES: Record<Tone, string> = {
  blue: "bg-brand-100 text-brand-800",
  green: "bg-green-100 text-green-700",
  amber: "bg-amber-100 text-amber-800",
  red: "bg-red-100 text-red-700",
  slate: "bg-mist-100 text-mist-700",
  sun: "bg-sun-100 text-amber-800",
};

export function Badge({ tone = "slate", children }: { tone?: Tone; children: ReactNode }) {
  return <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${TONES[tone]}`}>{children}</span>;
}

export function Spinner({ className = "" }: { className?: string }) {
  return <span className={`inline-block size-4 animate-spin rounded-full border-2 border-current border-r-transparent ${className}`} aria-label="Chargement" />;
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-xl bg-mist-200/70 ${className}`} />;
}

export function EmptyState({ icon: Icon, title, description, action }: { icon: LucideIcon; title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      <div className="mb-4 flex size-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
        <Icon className="size-7" />
      </div>
      <h3 className="text-base font-bold text-brand-900">{title}</h3>
      {description && <p className="mt-1 max-w-sm text-sm text-mist-500">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-extrabold text-brand-900 sm:text-3xl">{title}</h1>
        {description && <p className="mt-1 text-sm text-mist-500">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function StatCard({ label, value, icon: Icon, tone = "blue", hint }: { label: string; value: ReactNode; icon: LucideIcon; tone?: "blue" | "sun" | "green" | "red" | "slate"; hint?: string }) {
  const ICON_TONES = {
    blue: "bg-brand-100 text-brand-700",
    sun: "bg-sun-100 text-amber-700",
    green: "bg-green-100 text-green-700",
    red: "bg-red-100 text-red-600",
    slate: "bg-mist-100 text-mist-700",
  };
  return (
    <div className="card flex items-start gap-4 p-5">
      <div className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${ICON_TONES[tone]}`}>
        <Icon className="size-5" />
      </div>
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wide text-mist-500">{label}</p>
        <p className="mt-1 truncate text-2xl font-extrabold text-brand-900">{value}</p>
        {hint && <p className="mt-0.5 text-xs text-mist-500">{hint}</p>}
      </div>
    </div>
  );
}

export function Field({ label, error, hint, htmlFor, children }: { label: string; error?: string; hint?: string; htmlFor?: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="label">
        {label}
      </label>
      {children}
      {error ? (
        <p role="alert" className="mt-1.5 text-xs font-medium text-red-600">
          {error}
        </p>
      ) : (
        hint && <p className="mt-1.5 text-xs text-mist-500">{hint}</p>
      )}
    </div>
  );
}

export function Avatar({ initials, color, size = "md" }: { initials: string; color: string; size?: "sm" | "md" | "lg" }) {
  const dims = { sm: "size-8 text-xs", md: "size-10 text-sm", lg: "size-20 text-2xl" }[size];
  return (
    <div className={`flex shrink-0 items-center justify-center rounded-2xl font-extrabold text-white ${dims}`} style={{ backgroundColor: color }}>
      {initials}
    </div>
  );
}
