import { clsx, type ClassValue } from "clsx";
import type { LucideIcon } from "lucide-react";
import { twMerge } from "tailwind-merge";
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from "react";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function Button({
  variant = "primary",
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "quiet" | "ghost" | "danger" }) {
  const look = {
    primary: "bg-brass text-on-accent hover:bg-brass-2",
    quiet: "border border-line bg-surface-2 text-ivory hover:border-brass",
    ghost: "text-ivory hover:bg-surface-2",
    danger: "bg-danger text-on-accent",
  }[variant];
  return (
    <button
      className={cn(
        "inline-flex h-11 items-center justify-center gap-2 rounded-lg px-4 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-40",
        look,
        className,
      )}
      {...props}
    />
  );
}

export function Panel({ children, className }: { children: ReactNode; className?: string }) {
  return <section className={cn("rounded-xl border border-line bg-surface p-4", className)}>{children}</section>;
}

/** An icon-only control, with the label kept for the screen reader and the tooltip. */
export function IconButton({
  icon: Icon,
  label,
  active,
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { icon: LucideIcon; label: string; active?: boolean }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cn(
        "grid h-10 w-10 shrink-0 cursor-pointer place-items-center rounded-lg border border-line bg-surface-2 text-ivory transition hover:border-brass disabled:cursor-not-allowed disabled:opacity-40",
        active && "border-brass text-brass",
        className,
      )}
      {...props}
    >
      <Icon className="h-4 w-4" aria-hidden />
    </button>
  );
}

export function CollapsiblePanel({
  title,
  collapsed,
  onToggle,
  bodyClassName,
  children,
}: {
  title: string;
  collapsed: boolean;
  onToggle: () => void;
  bodyClassName?: string;
  children: ReactNode;
}) {
  return (
    <Panel className={cn("min-w-0", collapsed ? "py-2" : "p-3")}>
      <div className="flex items-center justify-between gap-2">
        <h2 className={collapsed ? "text-sm font-medium text-mist" : "text-lg"}>{title}</h2>
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={!collapsed}
          aria-label={collapsed ? `Expand ${title}` : `Collapse ${title}`}
          className="rounded-md px-2 py-1 text-xs text-mist hover:bg-surface-2 hover:text-ivory"
        >
          {collapsed ? "Expand" : "Collapse"}
        </button>
      </div>
      {!collapsed && <div className={cn("mt-2 min-w-0", bodyClassName)}>{children}</div>}
    </Panel>
  );
}

export function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1 text-sm text-mist">
      {label}
      {children}
    </label>
  );
}

/**
 * The same titled block for a set of buttons rather than one input. A `<label>` cannot be used here:
 * a button is labelable, so the first control inside it takes the whole block as its accessible name.
 */
export function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={label} className="flex flex-col gap-1 text-sm text-mist">
      <span>{label}</span>
      {children}
    </div>
  );
}

export function TextInput(props: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={cn(
        "h-11 rounded-lg border border-line bg-canvas px-3 text-ivory outline-none placeholder:text-mist",
        props.className,
      )}
    />
  );
}

export function Meter({
  value,
  label,
  detail,
  indeterminate = false,
}: {
  value: number;
  label?: string;
  detail?: string;
  indeterminate?: boolean;
}) {
  const pct = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div>
      {label && (
        <div className="mb-1 flex justify-between text-xs text-mist">
          <span>{label}</span>
          <span className="tabular-nums">{indeterminate ? "—" : `${pct}%`}</span>
        </div>
      )}
      <div
        className="h-2 overflow-hidden rounded-full bg-surface-2"
        role={indeterminate ? "progressbar" : "meter"}
        aria-valuenow={indeterminate ? undefined : pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuetext={label}
      >
        {/* No width transition on purpose: an eased bar makes a real counter indistinguishable from a fake one. */}
        <div
          className={cn("h-full bg-brass", indeterminate && "meter-indeterminate")}
          style={{ width: `${pct}%` }}
        />
      </div>
      {detail && <p className="mt-1 text-xs tabular-nums text-mist">{detail}</p>}
    </div>
  );
}

export function Pill({ children, tone = "mist" }: { children: ReactNode; tone?: "mist" | "brass" | "ok" | "danger" }) {
  const look = {
    mist: "bg-surface-2 text-mist",
    brass: "bg-brass text-on-accent",
    ok: "bg-ok text-on-accent",
    danger: "bg-danger text-on-accent",
  }[tone];
  return <span className={cn("inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium", look)}>{children}</span>;
}
