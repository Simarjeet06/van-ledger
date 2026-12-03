import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { FleetFields } from "@/components/fleet-fields";
import { MonthPicker } from "@/components/month-picker";
import { requireRole } from "@/lib/auth";
import { fleetPath, getFleets, getMonthEntries, getProfiles } from "@/lib/data";
import { currentMonth, formatMonth, formatRupees, isValidMonth } from "@/lib/dates";
import { formatPlate } from "@/lib/fleet";
import { driverBalances, summarize, type Summary } from "@/lib/summary";
import { createFleet } from "./actions";

// Admin home: every van with this month's money, then the van's own pages.
export default async function FleetsPage({ searchParams }: PageProps<"/admin">) {
  await requireRole("admin");
  const params = await searchParams;
  const month = isValidMonth(params.month as string) ? (params.month as string) : currentMonth();

  const [fleets, entries, profiles] = await Promise.all([
    getFleets(),
    getMonthEntries(month, null),
    getProfiles(),
  ]);
  const drivers = profiles.filter((p) => p.role === "driver");
  const admins = profiles.filter((p) => p.role === "admin");

  const perFleet = fleets.map((fleet) => {
    const fleetDrivers = drivers.filter((d) => d.fleet_id === fleet.id);
    const expenses = entries.expenses.filter((e) => e.fleet_id === fleet.id);
    const payments = entries.payments.filter((p) => p.fleet_id === fleet.id);
    const balances = driverBalances(
      fleetDrivers.filter((d) => d.active),
      expenses,
      entries.driverPayments,
    );
    return {
      fleet,
      summary: summarize(expenses, payments, balances),
      driverCount: fleetDrivers.filter((d) => d.active).length,
    };
  });
  const shown = perFleet.filter((f) => f.fleet.active);
  const inactive = perFleet.filter((f) => !f.fleet.active);
  const total = (pick: (s: Summary) => number) => shown.reduce((sum, f) => sum + pick(f.summary), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Fleets</h1>
          <p className="text-sm text-muted">{formatMonth(month)} · tap a van to open it</p>
        </div>
        <MonthPicker month={month} />
      </div>

      {shown.length > 1 && (
        <section className="grid grid-cols-3 gap-3 rounded-2xl border border-line bg-surface p-4 shadow-sm shadow-black/20">
          <p className="col-span-3 text-sm font-semibold">All fleets</p>
          <Stat label="Earnings" value={total((s) => s.earnings.total)} />
          <Stat label="Expenses" value={total((s) => s.expenses.total + s.salaries.total)} />
          <Stat label="Profit" value={total((s) => s.profit.total)} strong />
        </section>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {shown.map(({ fleet, summary, driverCount }) => (
          <Link
            key={fleet.id}
            href={`${fleetPath(fleet.id)}?month=${month}`}
            className="group rounded-2xl border border-line bg-surface p-4 shadow-sm shadow-black/20 transition-colors hover:border-accent/60 hover:bg-raised"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-lg font-semibold">{fleet.name}</p>
                <p className="truncate text-sm text-muted">
                  {[fleet.vehicle, fleet.route, `${driverCount} driver${driverCount === 1 ? "" : "s"}`]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
              {fleet.reg_number ? (
                <span className="shrink-0 rounded-md border border-line-strong bg-canvas px-2 py-0.5 font-mono text-xs tracking-wider">
                  {formatPlate(fleet.reg_number)}
                </span>
              ) : (
                <span className="shrink-0 text-xs text-subtle">No plate added</span>
              )}
            </div>
            <div className="mt-4 grid grid-cols-3 gap-3">
              <Stat label="Earnings" value={summary.earnings.total} />
              <Stat label="Expenses" value={summary.expenses.total + summary.salaries.total} />
              <Stat label="Profit" value={summary.profit.total} strong />
            </div>
            <p className="mt-3 text-sm font-medium text-accent-fg group-hover:underline">Open {fleet.name} →</p>
          </Link>
        ))}

        <details className="rounded-2xl border border-dashed border-line-strong p-4 open:border-solid open:bg-surface">
          <summary className="cursor-pointer list-none text-center font-medium text-accent-fg">
            + Add a van
          </summary>
          <div className="mt-4">
            <ActionForm action={createFleet} submitLabel="Add van">
              <FleetFields />
            </ActionForm>
          </div>
        </details>
      </div>

      {inactive.length > 0 && (
        <section>
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-subtle">Inactive vans</h2>
          <ul className="divide-y divide-line rounded-xl border border-line bg-surface text-sm">
            {inactive.map(({ fleet }) => (
              <li key={fleet.id}>
                <Link href={fleetPath(fleet.id)} className="block px-4 py-3 hover:bg-raised">
                  {fleet.name}
                  {fleet.reg_number && <span className="text-subtle"> · {formatPlate(fleet.reg_number)}</span>}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-subtle">Admins</h2>
        <ul className="divide-y divide-line rounded-xl border border-line bg-surface text-sm">
          {admins.map((a) => (
            <li key={a.id} className="px-4 py-2.5">
              {a.full_name} <span className="text-subtle">· @{a.username} · {a.phone}</span>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-xs text-subtle">Admins can see and manage every van.</p>
      </section>
    </div>
  );
}

function Stat({ label, value, strong = false }: { label: string; value: number; strong?: boolean }) {
  return (
    <div className="min-w-0">
      <p className="text-xs text-subtle">{label}</p>
      <p
        className={`truncate tabular-nums ${strong ? "text-base font-bold" : "font-semibold"} ${
          strong && value < 0 ? "text-bad-fg" : ""
        }`}
      >
        {formatRupees(value)}
      </p>
    </div>
  );
}
