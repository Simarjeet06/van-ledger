import Link from "next/link";
import { CategoryBars, DailyChart } from "@/components/charts";
import { CATEGORY_ICONS, Icon } from "@/components/icons";
import { MonthPicker } from "@/components/month-picker";
import { ActionTile, Card, CardTitle, MoneySum } from "@/components/money";
import { Pa } from "@/components/pa";
import { requireRole } from "@/lib/auth";
import { CATEGORY_LABELS, CATEGORY_PA, SHIFT_LABELS, SHIFT_PA, type Shift } from "@/lib/constants";
import { fleetPath, getMonthEntries, getProfiles } from "@/lib/data";
import {
  addDays,
  currentMonth,
  formatDate,
  formatRupees,
  isValidMonth,
  monthRange,
  todayIST,
} from "@/lib/dates";
import { dailySeries, driverBalances, summarize } from "@/lib/summary";

// Categories that come as monthly bills, not as receipts from the road.
const NO_BILL_NEEDED = new Set(["emi", "insurance", "permit_tax", "substitute"]);

export default async function FleetHome({ params: routeParams, searchParams }: PageProps<"/admin/fleets/[fleetId]">) {
  await requireRole("admin");
  const { fleetId } = await routeParams;
  const base = fleetPath(fleetId);
  const params = await searchParams;
  const month = isValidMonth(params.month as string) ? (params.month as string) : currentMonth();
  const isThisMonth = month === currentMonth();
  const today = todayIST();

  const [entries, profiles] = await Promise.all([getMonthEntries(month, fleetId), getProfiles()]);
  const names = new Map(profiles.map((p) => [p.id, p.full_name.split(" ")[0]]));

  const drivers = profiles.filter((p) => p.role === "driver" && p.active && p.fleet_id === fleetId);
  const balances = driverBalances(drivers, entries.expenses, entries.driverPayments);
  const sum = summarize(entries.expenses, entries.payments, balances);
  const wentOut = sum.expenses.total + sum.salaries.total;
  const left = sum.profit.total;

  // Today (only when looking at this month)
  const todayIn = entries.payments.filter((p) => p.entry_date === today).reduce((s, p) => s + p.amount, 0);
  const todayExpenses = entries.expenses.filter((e) => e.entry_date === today);
  const todayOut = todayExpenses.reduce((s, e) => s + e.amount, 0);
  const notWrittenToday = drivers.filter((d) => !todayExpenses.some((e) => e.created_by === d.id));

  // To do
  const toPay = balances.filter((b) => b.remaining > 0);
  const noBill = entries.expenses.filter((e) => !e.bill_path && !NO_BILL_NEEDED.has(e.category));

  const { from, to } = monthRange(month);
  const days: string[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) days.push(d);

  const vanBills = entries.expenses.filter((e) => e.shift === "common");
  const vanBillsByCategory = [...new Set(vanBills.map((e) => e.category))].map((c) => ({
    category: c,
    amount: vanBills.filter((e) => e.category === c).reduce((s, e) => s + e.amount, 0),
  }));

  const latest = [
    ...entries.payments.map((p) => ({
      key: `p-${p.id}`,
      kind: "in" as const,
      title: "Money came in",
      detail: `${p.payer} · ${formatDate(p.entry_date)} · by ${names.get(p.created_by) ?? "unknown"}`,
      shift: p.shift as Shift | "common",
      amount: p.amount,
      date: p.entry_date,
      created: p.created_at,
    })),
    ...entries.expenses.map((e) => ({
      key: `e-${e.id}`,
      kind: "out" as const,
      title: CATEGORY_LABELS[e.category],
      detail: `${e.reason} · ${formatDate(e.entry_date)} · by ${names.get(e.created_by) ?? "unknown"}${e.bill_path ? " · bill ✓" : ""}`,
      shift: e.shift,
      amount: e.amount,
      date: e.entry_date,
      created: e.created_at,
      category: e.category,
    })),
  ]
    .sort((a, b) => b.date.localeCompare(a.date) || b.created.localeCompare(a.created))
    .slice(0, 6);

  const shiftCards = (["day", "night"] as const).map((s) => ({
    shift: s,
    who: drivers.filter((d) => d.shift === s).map((d) => d.full_name.split(" ")[0]).join(", "),
  }));

  return (
    <div className="flex flex-col gap-6">
      <section className="rounded-3xl bg-ink px-5 py-6 text-white sm:px-7">
        <MonthPicker month={month} dark />
        <h1 className="mt-4 font-display text-[clamp(30px,4.6vw,46px)] leading-[1.05] font-bold tracking-tight text-balance">
          {left < 0
            ? `${formatRupees(-left)} loss ${isThisMonth ? "this month" : "that month"}`
            : `${formatRupees(left)} left in hand ${isThisMonth ? "this month" : "that month"}`}
        </h1>
        <Pa className="mt-1.5 block text-xl text-ink-fg">
          {left < 0 ? `ਇਸ ਮਹੀਨੇ ${formatRupees(-left)} ਘਾਟਾ` : `ਇਸ ਮਹੀਨੇ ${formatRupees(left)} ਬਚੇ`}
        </Pa>
        <div className="mt-5">
          <MoneySum
            cameIn={sum.earnings.total}
            wentOut={wentOut}
            wentOutNote={`Expenses ${formatRupees(sum.expenses.total)} + salaries ${formatRupees(sum.salaries.total)}`}
          />
        </div>
      </section>

      <section aria-label="Quick actions" className="grid gap-3 sm:grid-cols-3">
        <ActionTile href={`${base}/entries/new-payment`} tone="in" symbol="+" en="Money came in" pa="ਪੈਸੇ ਆਏ" />
        <ActionTile href={`${base}/entries/new-expense`} tone="out" symbol="−" en="Add expense" pa="ਖ਼ਰਚਾ ਲਿਖੋ" />
        <ActionTile href={`${base}/drivers`} tone="ink" icon="person" en="Pay a driver" pa="ਤਨਖ਼ਾਹ ਦਿਓ" />
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border-2 border-warn bg-warn-soft p-5">
          <CardTitle en="To do" pa="ਕਰਨ ਵਾਲੇ ਕੰਮ" />
          {toPay.length === 0 && noBill.length === 0 ? (
            <p className="mt-3 flex items-center gap-2 font-semibold text-good-fg">
              <Icon name="check" size={22} strokeWidth={3} /> All done. <Pa>ਸਭ ਠੀਕ ਹੈ।</Pa>
            </p>
          ) : (
            <ul className="mt-2 divide-y divide-[#f1e2c2]">
              {toPay.map((b) => (
                <li key={b.driver.id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 py-3">
                  <span>
                    Pay <b>{b.driver.full_name}</b>{" "}
                    <span className="whitespace-nowrap tabular-nums">{formatRupees(b.remaining)}</span>
                  </span>
                  <Link
                    href={`${base}/drivers/${b.driver.id}?month=${month}`}
                    className="flex min-h-11 items-center rounded-xl bg-ink px-4 text-[15px] font-semibold text-white"
                  >
                    Pay now
                  </Link>
                </li>
              ))}
              {noBill.length > 0 && (
                <li className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 py-3">
                  <span>
                    {noBill.length} {noBill.length === 1 ? "expense has" : "expenses have"} no bill photo
                  </span>
                  <Link
                    href={`${base}/entries?month=${month}&kind=out`}
                    className="flex min-h-11 items-center rounded-xl border-[1.5px] border-ink px-4 text-[15px] font-semibold text-ink"
                  >
                    See them
                  </Link>
                </li>
              )}
            </ul>
          )}
        </section>

        {isThisMonth ? (
          <Card className="flex flex-col gap-3">
            <CardTitle en={`Today, ${formatDate(today).replace(/ \d{4}$/, "")}`} pa="ਅੱਜ" />
            <Line label="Came in" value={formatRupees(todayIn)} className="text-in" />
            <Line label="Went out" value={formatRupees(todayOut)} className="text-bad-fg" />
            <div className="flex items-baseline justify-between border-t-2 border-fg pt-2.5">
              <span className="font-bold">Left</span>
              <span className="text-[28px] font-bold whitespace-nowrap text-good-fg tabular-nums">
                {formatRupees(todayIn - todayOut)}
              </span>
            </div>
            {drivers.length > 0 && (
              <p className="mt-auto flex items-center gap-2 text-[15px] text-muted">
                {notWrittenToday.length === 0 ? (
                  <>
                    <Icon name="check" size={20} strokeWidth={3} className="text-good" />
                    {drivers.length === 1
                      ? `${drivers[0].full_name.split(" ")[0]} has written today's expenses.`
                      : "All drivers have written today's expenses."}
                  </>
                ) : (
                  <>
                    Nothing written today by{" "}
                    {notWrittenToday.map((d) => d.full_name.split(" ")[0]).join(" and ")}.
                  </>
                )}
              </p>
            )}
          </Card>
        ) : (
          <Card>
            <CardTitle en="Where the money went" pa="ਪੈਸੇ ਕਿੱਥੇ ਗਏ" />
            <div className="mt-4">
              <CategoryBars
                rows={sum.byCategory.map((c) => ({
                  label: CATEGORY_LABELS[c.category],
                  pa: CATEGORY_PA[c.category],
                  amount: c.amount,
                }))}
              />
            </div>
          </Card>
        )}
      </div>

      <div className={`grid gap-6 ${isThisMonth ? "lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]" : ""}`}>
        <Card>
          <CardTitle en="Money each day" pa="ਹਰ ਦਿਨ ਦਾ ਹਿਸਾਬ" />
          <div className="mt-3">
            <DailyChart days={dailySeries(entries.expenses, entries.payments, days)} />
          </div>
        </Card>
        {isThisMonth && (
          <Card>
            <CardTitle en="Where the money went" pa="ਪੈਸੇ ਕਿੱਥੇ ਗਏ" />
            <div className="mt-4">
              <CategoryBars
                rows={sum.byCategory.map((c) => ({
                  label: CATEGORY_LABELS[c.category],
                  pa: CATEGORY_PA[c.category],
                  amount: c.amount,
                }))}
              />
            </div>
          </Card>
        )}
      </div>

      <Card>
        <CardTitle en="Day and night shift" pa="ਦਿਨ ਤੇ ਰਾਤ" />
        <p className="mt-0.5 text-[15px] text-muted">Each shift&apos;s money after its costs and driver salary.</p>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {shiftCards.map(({ shift, who }) => (
            <div key={shift} className="rounded-2xl bg-soft p-4">
              <p className="mb-1.5 text-lg font-bold">
                {shift === "day" ? "☀" : "☾"} {SHIFT_LABELS[shift]} <Pa className="text-muted">{SHIFT_PA[shift]}</Pa>
                {who && <span className="font-medium text-muted"> · {who}</span>}
              </p>
              <Line label="Came in" value={formatRupees(sum.earnings[shift])} className="text-in" />
              <Line label="Costs" value={`−${formatRupees(sum.expenses[shift])}`} className="text-bad-fg" />
              <Line label="Salary" value={`−${formatRupees(sum.salaries[shift])}`} className="text-bad-fg" />
              <div className="mt-1.5 flex justify-between border-t border-line-strong pt-1.5 font-bold">
                <span>Left</span>
                <span className="text-xl whitespace-nowrap tabular-nums">{formatRupees(sum.profit[shift])}</span>
              </div>
            </div>
          ))}
          <div className="rounded-2xl bg-soft p-4">
            <p className="mb-1.5 text-lg font-bold">
              {SHIFT_LABELS.common} <Pa className="text-muted">{SHIFT_PA.common}</Pa>
            </p>
            {vanBillsByCategory.length === 0 ? (
              <p className="text-muted">None this month.</p>
            ) : (
              vanBillsByCategory.map((c) => (
                <Line key={c.category} label={CATEGORY_LABELS[c.category]} value={`−${formatRupees(c.amount)}`} className="text-bad-fg" />
              ))
            )}
            <p className="mt-1 text-sm text-muted">Shared by both shifts.</p>
            <div className="mt-1.5 flex justify-between border-t border-line-strong pt-1.5 font-bold">
              <span>Total</span>
              <span className="text-xl whitespace-nowrap text-bad-fg tabular-nums">−{formatRupees(sum.expenses.common)}</span>
            </div>
          </div>
        </div>
        <p className="mt-3 text-[15px] text-muted">
          {formatRupees(sum.profit.day)} + {formatRupees(sum.profit.night)} − {formatRupees(sum.expenses.common)} ={" "}
          <b className="text-fg">{formatRupees(left)} left in hand</b>. A driver&apos;s salary is lower when a
          substitute drove for them.
        </p>
      </Card>

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <CardTitle en="Latest entries" pa="ਨਵੀਆਂ ਐਂਟਰੀਆਂ" />
          <Link
            href={`${base}/entries?month=${month}`}
            className="flex min-h-11 items-center rounded-xl border-[1.5px] border-accent px-4 text-[15px] font-semibold text-accent"
          >
            See all entries
          </Link>
        </div>
        {latest.length === 0 ? (
          <p className="mt-3 text-muted">Nothing written this month yet.</p>
        ) : (
          <ul className="mt-1 divide-y divide-line">
            {latest.map((r) => (
              <li key={r.key} className="flex items-center gap-3 py-3">
                <span
                  className={`grid h-10 w-10 shrink-0 place-items-center rounded-full ${
                    r.kind === "in" ? "bg-in-soft text-in" : "bg-bad-soft text-bad-fg"
                  }`}
                >
                  {"category" in r && r.category ? (
                    <Icon name={CATEGORY_ICONS[r.category]} size={22} />
                  ) : (
                    <Icon name="in" size={22} strokeWidth={2.4} />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-bold">
                    {r.title} <span className="text-sm font-medium text-muted">· {SHIFT_LABELS[r.shift]}</span>
                  </p>
                  <p className="truncate text-[15px] text-muted">{r.detail}</p>
                </div>
                <span
                  className={`shrink-0 text-lg font-bold whitespace-nowrap tabular-nums ${
                    r.kind === "in" ? "text-in" : "text-bad-fg"
                  }`}
                >
                  {r.kind === "in" ? "+" : "−"}
                  {formatRupees(r.amount)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

function Line({ label, value, className = "" }: { label: string; value: string; className?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <span>{label}</span>
      <span className={`font-semibold whitespace-nowrap tabular-nums ${className}`}>{value}</span>
    </div>
  );
}
