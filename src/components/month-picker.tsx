import Link from "next/link";
import { currentMonth, formatMonth } from "@/lib/dates";

function shiftMonth(month: string, by: number): string {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + by, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

function monthOnly(month: string): string {
  return new Date(`${month}-01T00:00:00Z`).toLocaleDateString("en-IN", { month: "long", timeZone: "UTC" });
}

// "‹ November | December 2026 | January ›". The month lives in the URL
// (?month=2026-11), so other query values in `extra` are kept.
export function MonthPicker({
  month,
  extra,
  dark = false,
}: {
  month: string;
  extra?: Record<string, string | undefined>;
  dark?: boolean;
}) {
  const href = (m: string) => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(extra ?? {})) if (v) q.set(k, v);
    q.set("month", m);
    return `?${q}`;
  };
  const prev = shiftMonth(month, -1);
  const next = shiftMonth(month, 1);
  const canNext = next <= currentMonth();
  const btn = `flex min-h-11 items-center rounded-xl border px-3.5 text-[15px] font-semibold transition-colors ${
    dark ? "border-white/35 text-white hover:bg-white/10" : "border-line-strong bg-surface text-ink hover:bg-raised"
  }`;
  const off = `flex min-h-11 items-center rounded-xl border px-3.5 text-[15px] font-semibold ${
    dark ? "border-white/15 text-white/40" : "border-line text-subtle"
  }`;

  return (
    <nav aria-label="Choose month" className="flex flex-wrap items-center gap-2">
      <Link href={href(prev)} className={btn}>
        ‹ {monthOnly(prev)}
      </Link>
      <span className="px-2 text-lg font-bold">{formatMonth(month)}</span>
      {canNext ? (
        <Link href={href(next)} className={btn}>
          {monthOnly(next)} ›
        </Link>
      ) : (
        <span className={off} aria-disabled="true">
          {monthOnly(next)} ›
        </span>
      )}
    </nav>
  );
}
