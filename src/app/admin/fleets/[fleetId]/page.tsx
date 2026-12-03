import Link from "next/link";
import { CategoryBars, DailyChart } from "@/components/charts";
import { MonthPicker } from "@/components/month-picker";
import { ShiftTable } from "@/components/shift-table";
import { requireRole } from "@/lib/auth";
import { CATEGORY_LABELS } from "@/lib/constants";
import { fleetPath, getMonthEntries, getProfiles } from "@/lib/data";
import {
  currentMonth,
  formatDate,
  formatMonth,
  formatRupees,
  isValidMonth,
  monthRange,
  addDays,
  todayIST,
} from "@/lib/dates";
import { dailySeries, driverBalances, summarize } from "@/lib/summary";

export default async function FleetDashboard({ params: routeParams, searchParams }: PageProps<"/admin/fleets/[fleetId]">) {
  await requireRole("admin");
  const { fleetId } = await routeParams;
  const base = fleetPath(fleetId);
  const params = await searchParams;
  const month = isValidMonth(params.month as string) ? (params.month as string) : currentMonth();
  const today = todayIST();

  const [entries, todayEntries, profiles] = await Promise.all([
    getMonthEntries(month, fleetId),
    month === currentMonth() ? null : getMonthEntries(currentMonth(), fleetId),
    getProfiles(),
  ]);
  const thisMonth = todayEntries ?? entries;

  const drivers = profiles.filter((p) => p.role === "driver" && p.active && p.fleet_id === fleetId);
  const balances = driverBalances(drivers, entries.expenses, entries.driverPayments);
  const month_ = summarize(entries.expenses, entries.payments, balances);
  const today_ = summarize(
    thisMonth.expenses.filter((e) => e.entry_date === today),
    thisMonth.payments.filter((p) => p.entry_date === today),
    null,
  );

  const { from, to } = monthRange(month);
  const days: string[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) days.push(d);

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-line bg-surface shadow-sm shadow-black/20 p-4">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg font-semibold">Today · {formatDate(today)}</h2>
          <div className="flex gap-2 text-sm">
            <Link href={`${base}/entries/new-expense`} className="rounded-lg bg-bad px-3 py-2 font-medium text-white transition-colors hover:bg-bad-hover">
              − Expense
            </Link>
            <Link href={`${base}/entries/new-payment`} className="rounded-lg bg-good px-3 py-2 font-medium text-white transition-colors hover:bg-good-hover">
              + Payment
            </Link>
          </div>
        </div>
        <ShiftTable
          rows={[
            { label: "Earnings", totals: today_.earnings },
            { label: "Expenses", totals: today_.expenses },
            { label: "Net", totals: today_.profit, emphasis: true },
          ]}
        />
      </section>

      <section className="rounded-2xl border border-line bg-surface shadow-sm shadow-black/20 p-4">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-lg font-semibold">{formatMonth(month)}</h2>
          <MonthPicker month={month} />
        </div>
        <ShiftTable
          rows={[
            { label: "Earnings", totals: month_.earnings },
            { label: "Expenses", totals: month_.expenses },
            { label: "Driver salaries", totals: month_.salaries },
            { label: "Profit", totals: month_.profit, emphasis: true },
          ]}
        />
        <p className="mt-2 text-xs text-subtle">
          Driver salaries are counted under each driver&apos;s shift, after taking off what was paid
          to substitutes (substitute pay is already in Expenses).
        </p>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-line bg-surface shadow-sm shadow-black/20 p-4">
          <h2 className="mb-3 font-semibold">Daily earnings vs expenses</h2>
          <DailyChart days={dailySeries(entries.expenses, entries.payments, days)} />
        </section>
        <section className="rounded-2xl border border-line bg-surface shadow-sm shadow-black/20 p-4">
          <h2 className="mb-3 font-semibold">Where the money went</h2>
          <CategoryBars
            rows={month_.byCategory.map((c) => ({ label: CATEGORY_LABELS[c.category], amount: c.amount }))}
          />
        </section>
      </div>

      <section className="rounded-2xl border border-line bg-surface shadow-sm shadow-black/20 p-4">
        <h2 className="mb-3 font-semibold">Driver salary left to pay · {formatMonth(month)}</h2>
        {balances.length === 0 ? (
          <p className="text-sm text-subtle">
            No drivers yet. <Link href={`${base}/drivers`} className="text-accent-fg underline">Add a driver</Link>
          </p>
        ) : (
          <ul className="divide-y divide-line">
            {balances.map((b) => (
              <li key={b.driver.id} className="flex items-center justify-between py-2 text-sm">
                <Link href={`${base}/drivers/${b.driver.id}?month=${month}`} className="font-medium text-accent-fg">
                  {b.driver.full_name}
                </Link>
                <span className="tabular-nums">
                  <span className="text-subtle">of {formatRupees(b.salary)} · </span>
                  <span className="font-semibold">{formatRupees(b.remaining)}</span> left
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
