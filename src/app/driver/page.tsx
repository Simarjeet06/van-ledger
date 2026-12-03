import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { CATEGORY_LABELS, SHIFT_LABELS, type Category } from "@/lib/constants";
import { addDays, formatDateTime, formatRupees, todayIST } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";

export default async function DriverHome({ searchParams }: PageProps<"/driver">) {
  const profile = await requireRole("driver");
  const { saved } = await searchParams;
  const yesterday = addDays(todayIST(), -1);

  // Row-level security only returns this driver's own expenses from today and
  // yesterday. Drivers never see payments received; income is for admins only.
  const supabase = await createClient();
  const [{ data: expenses }, { data: fleet }] = await Promise.all([
    supabase
      .from("expenses")
      .select("id, category, amount, reason, created_at")
      .gte("entry_date", yesterday)
      .order("created_at", { ascending: false }),
    supabase.from("fleets").select("name").eq("id", profile.fleet_id!).maybeSingle(),
  ]);

  const recent = (expenses ?? []).map((e) => ({
    id: e.id,
    label: CATEGORY_LABELS[e.category as Category],
    detail: e.reason,
    amount: Number(e.amount),
    created_at: e.created_at,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold">Hello, {profile.full_name.split(" ")[0]}</h1>
        <p className="text-sm text-muted">
          Expenses are saved for {fleet?.name ?? "your van"},{" "}
          {SHIFT_LABELS[profile.shift!].toLowerCase()} shift.
        </p>
      </div>

      {saved && (
        <p role="status" className="rounded-lg border border-good/30 bg-good-soft px-3 py-2 text-sm font-medium text-good-fg">
          ✓ Expense saved.
        </p>
      )}

      <div className="grid gap-3">
        <Link
          href="/driver/expense"
          className="rounded-2xl bg-bad px-5 py-6 text-center text-xl font-semibold text-white shadow-lg shadow-bad/20 transition active:scale-[0.98] active:bg-bad-hover"
        >
          − Add Expense
          <span className="block text-sm font-normal opacity-90">Diesel, tea, repair, toll…</span>
        </Link>
      </div>

      <section>
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-subtle">
          Your expenses (today &amp; yesterday)
        </h2>
        {recent.length === 0 ? (
          <p className="rounded-lg border border-dashed border-line-strong px-3 py-4 text-center text-sm text-subtle">
            Nothing entered yet.
          </p>
        ) : (
          <ul className="divide-y divide-line rounded-xl border border-line bg-surface">
            {recent.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <p className="font-medium">{r.label}</p>
                  <p className="truncate text-sm text-muted">
                    {r.detail} · {formatDateTime(r.created_at)}
                  </p>
                </div>
                <span className="shrink-0 font-semibold text-bad-fg">−{formatRupees(r.amount)}</span>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-2 text-xs text-subtle">
          Made a mistake? Ask the admin to correct it.
        </p>
      </section>
    </div>
  );
}
