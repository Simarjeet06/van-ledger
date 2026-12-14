import Link from "next/link";
import { DeleteEntryButton } from "@/components/delete-button";
import { CATEGORY_ICONS, Icon } from "@/components/icons";
import { MonthPicker } from "@/components/month-picker";
import { ActionTile } from "@/components/money";
import { Pa } from "@/components/pa";
import { inputClass } from "@/components/ui";
import { requireRole } from "@/lib/auth";
import { CATEGORY_LABELS, CATEGORY_PA, SHIFT_LABELS, type Category, type EntryShift } from "@/lib/constants";
import { fleetPath, getMonthEntries, getProfiles, signBillUrls } from "@/lib/data";
import {
  addDays,
  currentMonth,
  formatDate,
  formatDateTime,
  formatRupees,
  isValidMonth,
  todayIST,
} from "@/lib/dates";

type Row = {
  kind: "expense" | "payment";
  id: string;
  date: string;
  shift: EntryShift;
  category: Category | null;
  title: string;
  pa: string;
  detail: string;
  amount: number;
  bill_path: string | null;
  created_by: string;
  created_at: string;
  updated_by: string | null;
  updated_at: string | null;
};

const SHIFTS = [
  { key: "all", label: "Both shifts" },
  { key: "day", label: "☀ Day" },
  { key: "night", label: "☾ Night" },
  { key: "common", label: "Van bills" },
];
const KINDS = [
  { key: "all", label: "Everything" },
  { key: "in", label: "Came in" },
  { key: "out", label: "Went out" },
];

export default async function EntriesPage({ params: routeParams, searchParams }: PageProps<"/admin/fleets/[fleetId]/entries">) {
  await requireRole("admin");
  const { fleetId } = await routeParams;
  const base = fleetPath(fleetId);
  const params = await searchParams;
  const month = isValidMonth(params.month as string) ? (params.month as string) : currentMonth();
  const shift = SHIFTS.some((s) => s.key === params.shift) ? (params.shift as string) : "all";
  const kind = KINDS.some((k) => k.key === params.kind) ? (params.kind as string) : "all";
  const q = String(params.q ?? "").trim().toLowerCase();
  const today = todayIST();
  const yesterday = addDays(today, -1);

  const [{ expenses, payments }, profiles] = await Promise.all([
    getMonthEntries(month, fleetId),
    getProfiles(),
  ]);
  const people = new Map(profiles.map((p) => [p.id, p.full_name.split(" ")[0]]));
  const names = new Map(profiles.map((p) => [p.id, p.full_name]));

  const rows: Row[] = [
    ...expenses.map((e) => ({
      kind: "expense" as const,
      id: e.id,
      date: e.entry_date,
      shift: e.shift,
      category: e.category,
      title: CATEGORY_LABELS[e.category],
      pa: CATEGORY_PA[e.category],
      detail:
        e.category === "substitute"
          ? `${e.reason} (drove for ${names.get(e.driver_id!) ?? "driver"})`
          : e.odometer_km
            ? `${e.reason} · ${e.odometer_km.toLocaleString("en-IN")} km`
            : e.reason,
      amount: e.amount,
      bill_path: e.bill_path,
      created_by: e.created_by,
      created_at: e.created_at,
      updated_by: e.updated_by,
      updated_at: e.updated_at,
    })),
    ...payments.map((p) => ({
      kind: "payment" as const,
      id: p.id,
      date: p.entry_date,
      shift: p.shift,
      category: null,
      title: "Money came in",
      pa: "ਪੈਸੇ ਆਏ",
      detail:
        p.period_from === p.period_to
          ? `${p.payer}${p.note ? ` · ${p.note}` : ""}`
          : `${p.payer} · for ${formatDate(p.period_from)} – ${formatDate(p.period_to)}${p.note ? ` · ${p.note}` : ""}`,
      amount: p.amount,
      bill_path: p.bill_path,
      created_by: p.created_by,
      created_at: p.created_at,
      updated_by: p.updated_by,
      updated_at: p.updated_at,
    })),
  ]
    .filter((r) => shift === "all" || r.shift === shift)
    .filter((r) => kind === "all" || (kind === "in") === (r.kind === "payment"))
    .filter(
      (r) =>
        !q ||
        [r.title, r.detail, people.get(r.created_by) ?? "", SHIFT_LABELS[r.shift]].some((t) =>
          t.toLowerCase().includes(q),
        ),
    )
    .sort((a, b) => b.date.localeCompare(a.date) || b.created_at.localeCompare(a.created_at));

  const bills = await signBillUrls(rows.map((r) => r.bill_path));
  const totalIn = rows.filter((r) => r.kind === "payment").reduce((s, r) => s + r.amount, 0);
  const totalOut = rows.filter((r) => r.kind === "expense").reduce((s, r) => s + r.amount, 0);
  const dates = [...new Set(rows.map((r) => r.date))];
  const dayName = (d: string) =>
    d === today ? "Today" : d === yesterday ? "Yesterday" : formatDate(d).replace(/ \d{4}$/, "");

  const link = (change: Record<string, string>) => {
    const sp = new URLSearchParams({ month, shift, kind, ...(q ? { q } : {}), ...change });
    for (const [k, v] of [...sp.entries()]) if (v === "all") sp.delete(k);
    return `${base}/entries?${sp}`;
  };
  const chip = (on: boolean) =>
    `flex min-h-11 items-center rounded-full border-[1.5px] px-4 text-[15px] font-semibold transition-colors ${
      on ? "border-ink bg-ink text-white" : "border-line-strong bg-surface text-ink hover:border-ink"
    }`;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[clamp(30px,4vw,40px)] leading-tight font-bold tracking-tight">
            All entries <Pa className="text-[0.65em] text-muted">ਸਾਰਾ ਹਿਸਾਬ</Pa>
          </h1>
          <div className="mt-2">
            <MonthPicker month={month} extra={{ shift, kind, q }} />
          </div>
        </div>
        <div className="grid w-full gap-3 sm:w-auto sm:grid-cols-2">
          <ActionTile href={`${base}/entries/new-payment`} tone="in" symbol="+" en="Money came in" pa="ਪੈਸੇ ਆਏ" />
          <ActionTile href={`${base}/entries/new-expense`} tone="out" symbol="−" en="Add expense" pa="ਖ਼ਰਚਾ ਲਿਖੋ" />
        </div>
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-line bg-soft p-4">
        <form className="flex flex-wrap gap-2" role="search">
          <input type="hidden" name="month" value={month} />
          {shift !== "all" && <input type="hidden" name="shift" value={shift} />}
          {kind !== "all" && <input type="hidden" name="kind" value={kind} />}
          <label className="min-w-0 flex-[1_1_240px]">
            <span className="sr-only">Search entries</span>
            <input
              type="search"
              name="q"
              defaultValue={q}
              placeholder="Search: diesel, a name, toll…"
              className={`${inputClass} min-h-12 py-2 text-base`}
            />
          </label>
          <button className="min-h-12 rounded-xl bg-ink px-5 font-semibold text-white">Search</button>
          {q && (
            <Link href={link({ q: "" })} className="flex min-h-12 items-center px-2 font-semibold text-accent">
              Clear
            </Link>
          )}
        </form>
        <div className="flex flex-wrap gap-x-5 gap-y-2">
          <div role="group" aria-label="Shift" className="flex flex-wrap gap-1.5">
            {SHIFTS.map((s) => (
              <Link key={s.key} href={link({ shift: s.key })} aria-current={shift === s.key || undefined} className={chip(shift === s.key)}>
                {s.label}
              </Link>
            ))}
          </div>
          <div role="group" aria-label="Money in or out" className="flex flex-wrap gap-1.5">
            {KINDS.map((k) => (
              <Link key={k.key} href={link({ kind: k.key })} aria-current={kind === k.key || undefined} className={chip(kind === k.key)}>
                {k.label}
              </Link>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(170px,1fr))] gap-3">
        <Total label="Came in" pa="ਆਏ" value={formatRupees(totalIn)} className="text-in" />
        <Total label="Went out" pa="ਗਏ" value={formatRupees(totalOut)} className="text-bad-fg" />
        <Total
          label={totalIn - totalOut < 0 ? "Short by" : "Left"}
          pa={totalIn - totalOut < 0 ? "ਘਾਟਾ" : "ਬਚੇ"}
          value={formatRupees(Math.abs(totalIn - totalOut))}
        />
      </div>
      <p className="-mt-2 text-sm text-muted">
        Totals are for the {rows.length} {rows.length === 1 ? "entry" : "entries"} shown. Salaries are on the Drivers
        page.
      </p>

      {rows.length === 0 ? (
        <p className="rounded-2xl border-2 border-dashed border-line-strong px-4 py-10 text-center text-lg text-muted">
          No entries match. <Pa>ਕੋਈ ਐਂਟਰੀ ਨਹੀਂ।</Pa>
        </p>
      ) : (
        dates.map((d) => (
          <section key={d}>
            <h2 className="mb-1 text-lg font-bold">{dayName(d)}</h2>
            <ul className="divide-y divide-line rounded-2xl border border-line bg-surface">
              {rows
                .filter((r) => r.date === d)
                .map((r) => {
                  const bill = r.bill_path ? bills.get(r.bill_path) : undefined;
                  const isIn = r.kind === "payment";
                  return (
                    <li key={`${r.kind}-${r.id}`} className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3">
                      <span
                        className={`grid h-11 w-11 shrink-0 place-items-center rounded-full ${
                          isIn ? "bg-in-soft text-in" : "bg-bad-soft text-bad-fg"
                        }`}
                      >
                        <Icon name={r.category ? CATEGORY_ICONS[r.category] : "in"} size={24} />
                      </span>
                      <div className="min-w-0 flex-[1_1_200px]">
                        <p className="font-bold">
                          {r.title} <Pa className="text-muted">{r.pa}</Pa>{" "}
                          <span className="ml-1 rounded-full bg-raised px-2.5 py-0.5 text-sm font-semibold text-muted">
                            {SHIFT_LABELS[r.shift]}
                          </span>
                        </p>
                        <p className="text-[15px] text-muted">{r.detail}</p>
                        <p className="text-sm text-subtle">
                          Written by {people.get(r.created_by) ?? "unknown"}
                          {r.updated_at && ` · fixed by ${people.get(r.updated_by ?? "") ?? "unknown"} on ${formatDateTime(r.updated_at)}`}
                        </p>
                      </div>
                      <span
                        className={`ml-auto text-xl font-bold whitespace-nowrap tabular-nums ${isIn ? "text-in" : "text-bad-fg"}`}
                      >
                        {isIn ? "+" : "−"}
                        {formatRupees(r.amount)}
                      </span>
                      <div className="flex w-full flex-wrap items-center justify-end gap-2 sm:w-auto">
                        {bill ? (
                          <a
                            href={bill}
                            target="_blank"
                            rel="noreferrer"
                            className="flex min-h-11 items-center gap-1.5 rounded-xl px-3 font-semibold text-accent hover:bg-in-soft"
                          >
                            <Icon name="camera" size={20} /> Bill
                          </a>
                        ) : (
                          !isIn && <span className="px-3 text-sm text-subtle">No bill</span>
                        )}
                        <Link
                          href={`${base}/entries/${r.kind}/${r.id}`}
                          className="flex min-h-11 items-center rounded-xl border-[1.5px] border-accent px-4 font-semibold text-accent"
                        >
                          Fix
                        </Link>
                        <DeleteEntryButton kind={r.kind} id={r.id} fleetId={fleetId} />
                      </div>
                    </li>
                  );
                })}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}

function Total({ label, pa, value, className = "" }: { label: string; pa: string; value: string; className?: string }) {
  return (
    <div className="rounded-2xl border border-line px-4 py-3">
      <p className="text-[15px] text-muted">
        {label} <Pa>{pa}</Pa>
      </p>
      <p className={`text-2xl font-bold whitespace-nowrap tabular-nums ${className}`}>{value}</p>
    </div>
  );
}
