import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { FleetFields } from "@/components/fleet-fields";
import { MonthPicker } from "@/components/month-picker";
import { MoneySum } from "@/components/money";
import { Pa } from "@/components/pa";
import { requireRole } from "@/lib/auth";
import { fleetPath, getFleets, getMonthEntries, getProfiles } from "@/lib/data";
import { currentMonth, formatRupees, isValidMonth } from "@/lib/dates";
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

  const totalIn = total((s) => s.earnings.total);
  const totalOut = total((s) => s.expenses.total + s.salaries.total);
  const left = totalIn - totalOut;
  const isThisMonth = month === currentMonth();
  const both = shown.length === 2 ? "both vans" : shown.length > 2 ? `all ${shown.length} vans` : "your van";

  return (
    <>
      <section className="bg-ink text-white">
        <div className="mx-auto max-w-6xl px-4 pt-2 pb-7">
          <MonthPicker month={month} dark />
          <h1 className="mt-4 font-display text-[clamp(30px,4.6vw,46px)] leading-[1.05] font-bold tracking-tight text-balance">
            {left < 0 ? `${formatRupees(-left)} loss` : `${formatRupees(left)} left in hand`} from {both}
            {isThisMonth ? " this month" : ""}
          </h1>
          <Pa className="mt-1.5 block text-xl text-ink-fg">
            {left < 0 ? `${formatRupees(-left)} ਘਾਟਾ` : `${formatRupees(left)} ਬਚੇ`}
          </Pa>
          {shown.length > 0 && (
            <div className="mt-5">
              <MoneySum cameIn={totalIn} wentOut={totalOut} wentOutNote="Expenses and driver salaries" />
            </div>
          )}
        </div>
      </section>

      <div className="mx-auto flex w-full max-w-6xl flex-col gap-7 px-4 py-6">
        <section>
          <h2 className="mb-3 text-xl font-bold">
            Choose a van <Pa className="text-muted">ਗੱਡੀ ਚੁਣੋ</Pa>
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map(({ fleet, summary, driverCount }) => {
              const cameIn = summary.earnings.total;
              const wentOut = summary.expenses.total + summary.salaries.total;
              const outShare = cameIn > 0 ? Math.min(100, (wentOut / cameIn) * 100) : wentOut > 0 ? 100 : 0;
              return (
                <Link
                  key={fleet.id}
                  href={`${fleetPath(fleet.id)}?month=${month}`}
                  className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-5 transition hover:border-accent hover:ring-3 hover:ring-in-soft"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xl font-bold">{fleet.name}</p>
                      <p className="text-[15px] text-muted">
                        {[fleet.vehicle, fleet.route, `${driverCount} driver${driverCount === 1 ? "" : "s"}`]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    </div>
                    {fleet.reg_number && (
                      <span className="shrink-0 rounded-md border-2 border-fg bg-[#fff7d6] px-2 py-0.5 text-sm font-bold tracking-wider whitespace-nowrap">
                        {formatPlate(fleet.reg_number)}
                      </span>
                    )}
                  </div>
                  <div>
                    <p className="text-[15px] text-muted">{summary.profit.total < 0 ? "Loss" : "Left in hand"}</p>
                    <p
                      className={`font-display text-[34px] leading-tight font-bold tabular-nums ${
                        summary.profit.total < 0 ? "text-bad-fg" : ""
                      }`}
                    >
                      {formatRupees(Math.abs(summary.profit.total))}
                    </p>
                  </div>
                  <div className="flex h-2.5 overflow-hidden rounded-full bg-raised" aria-hidden="true">
                    <span className="bg-bad" style={{ width: `${outShare}%` }} />
                    <span className="flex-1 bg-in" />
                  </div>
                  <div className="flex flex-wrap justify-between gap-2 text-[15px]">
                    <span>
                      Came in <b className="text-in tabular-nums">{formatRupees(cameIn)}</b>
                    </span>
                    <span>
                      Went out <b className="text-bad-fg tabular-nums">{formatRupees(wentOut)}</b>
                    </span>
                  </div>
                  <span className="font-semibold text-accent">Open {fleet.name} →</span>
                </Link>
              );
            })}

            <details className="group rounded-2xl border-2 border-dashed border-line-strong p-5 open:border-solid open:border-line open:bg-surface">
              <summary className="flex min-h-48 cursor-pointer list-none flex-col items-center justify-center gap-2 text-center group-open:min-h-0">
                <span aria-hidden="true" className="grid h-12 w-12 place-items-center rounded-full bg-in-soft text-3xl font-semibold text-in">
                  +
                </span>
                <span className="text-lg font-bold">
                  Add a van <Pa className="text-muted">ਨਵੀਂ ਗੱਡੀ</Pa>
                </span>
                <span className="max-w-56 text-[15px] text-muted group-open:hidden">
                  Each van keeps its own drivers, entries and bills.
                </span>
              </summary>
              <div className="mt-4">
                <ActionForm action={createFleet} submitLabel="Add van">
                  <FleetFields />
                </ActionForm>
              </div>
            </details>
          </div>
          {shown.length > 0 && (
            <p className="mt-3 text-[15px] text-muted">
              The bar shows what went out (orange) and what was left (blue) of the money that came in.
            </p>
          )}
        </section>

        {inactive.length > 0 && (
          <section>
            <h2 className="mb-2 text-lg font-bold">Vans not in use</h2>
            <ul className="divide-y divide-line rounded-2xl border border-line bg-surface">
              {inactive.map(({ fleet }) => (
                <li key={fleet.id}>
                  <Link href={fleetPath(fleet.id)} className="flex min-h-12 items-center px-4 py-3 hover:bg-raised">
                    {fleet.name}
                    {fleet.reg_number && <span className="text-muted">&nbsp;· {formatPlate(fleet.reg_number)}</span>}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section>
          <h2 className="text-lg font-bold">
            Admins <Pa className="text-muted">ਮਾਲਕ</Pa>
          </h2>
          <p className="mb-2 text-[15px] text-muted">Admins can see and change every van.</p>
          <ul className="divide-y divide-line rounded-2xl border border-line bg-surface">
            {admins.map((a) => (
              <li key={a.id} className="flex flex-wrap justify-between gap-x-3 px-4 py-3">
                <span className="font-semibold">{a.full_name}</span>
                <span className="text-muted tabular-nums">{a.phone}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}

