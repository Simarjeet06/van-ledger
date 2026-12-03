import Link from "next/link";
import { DeleteEntryButton } from "@/components/delete-button";
import { MonthPicker } from "@/components/month-picker";
import { requireRole } from "@/lib/auth";
import { CATEGORY_LABELS, SHIFT_LABELS, type EntryShift } from "@/lib/constants";
import { fleetPath, getMonthEntries, getProfiles, signBillUrls } from "@/lib/data";
import {
  currentMonth,
  formatDate,
  formatDateTime,
  formatMonth,
  formatRupees,
  isValidMonth,
} from "@/lib/dates";

type Row = {
  kind: "expense" | "payment";
  id: string;
  date: string;
  shift: EntryShift;
  title: string;
  detail: string;
  amount: number;
  bill_path: string | null;
  created_by: string;
  created_at: string;
  updated_by: string | null;
  updated_at: string | null;
};

const FILTERS = [
  { key: "all", label: "All" },
  { key: "day", label: "Day" },
  { key: "night", label: "Night" },
  { key: "common", label: "Common" },
];

export default async function EntriesPage({ params: routeParams, searchParams }: PageProps<"/admin/fleets/[fleetId]/entries">) {
  await requireRole("admin");
  const { fleetId } = await routeParams;
  const base = fleetPath(fleetId);
  const params = await searchParams;
  const month = isValidMonth(params.month as string) ? (params.month as string) : currentMonth();
  const shift = (params.shift as string) ?? "all";

  const [{ expenses, payments }, profiles] = await Promise.all([
    getMonthEntries(month, fleetId),
    getProfiles(),
  ]);
  const usernames = new Map(profiles.map((p) => [p.id, p.username]));
  const names = new Map(profiles.map((p) => [p.id, p.full_name]));

  const rows: Row[] = [
    ...expenses.map((e) => ({
      kind: "expense" as const,
      id: e.id,
      date: e.entry_date,
      shift: e.shift,
      title: CATEGORY_LABELS[e.category],
      detail:
        e.category === "substitute"
          ? `${e.reason} (for ${names.get(e.driver_id!) ?? "driver"})`
          : e.odometer_km
            ? `${e.reason} · ${e.odometer_km} km`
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
      title: "Payment received",
      detail:
        p.period_from === p.period_to
          ? `${p.payer}${p.note ? ` · ${p.note}` : ""}`
          : `${p.payer} · covers ${formatDate(p.period_from)} – ${formatDate(p.period_to)}${p.note ? ` · ${p.note}` : ""}`,
      amount: p.amount,
      bill_path: p.bill_path,
      created_by: p.created_by,
      created_at: p.created_at,
      updated_by: p.updated_by,
      updated_at: p.updated_at,
    })),
  ]
    .filter((r) => shift === "all" || r.shift === shift)
    .sort((a, b) => b.date.localeCompare(a.date) || b.created_at.localeCompare(a.created_at));

  const bills = await signBillUrls(rows.map((r) => r.bill_path));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 className="text-lg font-semibold">Entries · {formatMonth(month)}</h2>
        <div className="flex gap-2 text-sm">
          <Link href={`${base}/entries/new-expense`} className="rounded-lg bg-bad px-3 py-2 font-medium text-white transition-colors hover:bg-bad-hover">
            − Expense
          </Link>
          <Link href={`${base}/entries/new-payment`} className="rounded-lg bg-good px-3 py-2 font-medium text-white transition-colors hover:bg-good-hover">
            + Payment
          </Link>
        </div>
      </div>

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex gap-1 rounded-lg border border-line bg-surface p-1 text-sm">
          {FILTERS.map((f) => (
            <Link
              key={f.key}
              href={`${base}/entries?month=${month}&shift=${f.key}`}
              className={`rounded-md px-3 py-1.5 font-medium ${
                shift === f.key ? "bg-accent text-white" : "text-muted"
              }`}
            >
              {f.label}
            </Link>
          ))}
        </div>
        <MonthPicker month={month} extra={{ shift }} />
      </div>

      {rows.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line-strong bg-surface px-4 py-8 text-center text-subtle">
          No entries.
        </p>
      ) : (
        <ul className="divide-y divide-line rounded-xl border border-line bg-surface">
          {rows.map((r) => {
            const bill = r.bill_path ? bills.get(r.bill_path) : undefined;
            return (
              <li key={`${r.kind}-${r.id}`} className="space-y-1 px-4 py-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium">
                      {r.title}{" "}
                      <span className="ml-1 rounded bg-raised px-1.5 py-0.5 text-xs font-medium text-muted">
                        {SHIFT_LABELS[r.shift]}
                      </span>
                    </p>
                    <p className="text-sm text-muted">{r.detail}</p>
                  </div>
                  <span
                    className={`shrink-0 font-semibold tabular-nums ${
                      r.kind === "payment" ? "text-good-fg" : "text-bad-fg"
                    }`}
                  >
                    {r.kind === "payment" ? "+" : "−"}
                    {formatRupees(r.amount)}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-subtle">
                  <span>{formatDate(r.date)}</span>
                  <span>
                    by @{usernames.get(r.created_by) ?? "unknown"} · {formatDateTime(r.created_at)}
                  </span>
                  {r.updated_at && (
                    <span>
                      edited by @{usernames.get(r.updated_by ?? "") ?? "unknown"} ·{" "}
                      {formatDateTime(r.updated_at)}
                    </span>
                  )}
                  {bill && (
                    <a href={bill} target="_blank" rel="noreferrer" className="font-medium text-accent-fg underline">
                      View bill
                    </a>
                  )}
                  <span className="ml-auto flex gap-4">
                    <Link href={`${base}/entries/${r.kind}/${r.id}`} className="text-sm font-medium text-accent-fg">
                      Edit
                    </Link>
                    <DeleteEntryButton kind={r.kind} id={r.id} fleetId={fleetId} />
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
