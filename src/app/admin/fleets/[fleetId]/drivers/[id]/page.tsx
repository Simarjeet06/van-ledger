import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm } from "@/components/action-form";
import { MonthPicker } from "@/components/month-picker";
import { Field, inputClass } from "@/components/ui";
import { requireRole } from "@/lib/auth";
import { MIN_PASSWORD_LENGTH } from "@/lib/constants";
import { fleetPath, getFleets, getMonthEntries, getProfiles } from "@/lib/data";
import {
  currentMonth,
  formatDate,
  formatMonth,
  formatRupees,
  isValidMonth,
  todayIST,
} from "@/lib/dates";
import { driverBalances } from "@/lib/summary";
import { addDriverPayment, deleteDriverPayment, resetDriverPin, updateDriver } from "@/app/admin/actions";

export default async function DriverDetailPage({
  params,
  searchParams,
}: PageProps<"/admin/fleets/[fleetId]/drivers/[id]">) {
  await requireRole("admin");
  const { fleetId, id } = await params;
  const base = fleetPath(fleetId);
  const query = await searchParams;
  const month = isValidMonth(query.month as string) ? (query.month as string) : currentMonth();

  const [profiles, entries, fleets] = await Promise.all([
    getProfiles(),
    getMonthEntries(month, fleetId),
    getFleets(),
  ]);
  const driver = profiles.find((p) => p.id === id && p.role === "driver" && p.fleet_id === fleetId);
  if (!driver) notFound();
  const usernames = new Map(profiles.map((p) => [p.id, p.username]));

  const [balance] = driverBalances([driver], entries.expenses, entries.driverPayments);
  const substitutes = entries.expenses.filter((e) => e.category === "substitute" && e.driver_id === id);
  const payments = entries.driverPayments.filter((p) => p.driver_id === id);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Link href={`${base}/drivers`} className="text-sm font-medium text-accent-fg">
            ← Drivers
          </Link>
          <h2 className="text-xl font-semibold">{driver.full_name}</h2>
          <p className="text-sm text-muted">
            @{driver.username} · {driver.phone}
          </p>
        </div>
        <MonthPicker month={month} />
      </div>

      <section className="rounded-2xl border border-line bg-surface shadow-sm shadow-black/20 p-4">
        <h2 className="mb-3 font-semibold">Salary · {formatMonth(month)}</h2>
        <dl className="space-y-1 text-sm">
          <Line label="Monthly salary" value={formatRupees(balance.salary)} />
          <Line label="− Paid to substitutes" value={formatRupees(balance.substituteDeductions)} />
          <Line label="− Advances" value={formatRupees(balance.advances)} />
          <Line label="− Salary paid" value={formatRupees(balance.salaryPaid)} />
          <div className="flex justify-between border-t-2 border-line-strong pt-2 text-base font-semibold">
            <dt>Left to pay</dt>
            <dd className={`tabular-nums ${balance.remaining < 0 ? "text-bad-fg" : ""}`}>
              {formatRupees(balance.remaining)}
            </dd>
          </div>
        </dl>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-line bg-surface shadow-sm shadow-black/20 p-4">
          <h2 className="mb-3 font-semibold">Record advance or salary</h2>
          <ActionForm action={addDriverPayment.bind(null, id)} submitLabel="Save" resetOnSuccess>
            <Field label="Type">
              <select name="kind" required defaultValue="advance" className={inputClass}>
                <option value="advance">Advance</option>
                <option value="salary">Salary payment</option>
              </select>
            </Field>
            <Field label="Date">
              <input name="pay_date" type="date" required defaultValue={todayIST()} className={inputClass} />
            </Field>
            <Field label="Amount (₹)">
              <input name="amount" type="number" min="1" step="0.01" required className={inputClass} />
            </Field>
            <Field label="Note">
              <input name="note" className={inputClass} />
            </Field>
          </ActionForm>
          <p className="mt-2 text-xs text-subtle">
            Substitute pay is added from Entries → Expense → &quot;Substitute driver&quot;.
          </p>
        </section>

        <section className="rounded-2xl border border-line bg-surface shadow-sm shadow-black/20 p-4">
          <h2 className="mb-3 font-semibold">This month&apos;s history</h2>
          {substitutes.length + payments.length === 0 ? (
            <p className="text-sm text-subtle">Nothing recorded.</p>
          ) : (
            <ul className="divide-y divide-line text-sm">
              {substitutes.map((s) => (
                <li key={s.id} className="flex justify-between gap-3 py-2">
                  <span>
                    <span className="font-medium">Substitute</span> · {formatDate(s.entry_date)}
                    <span className="block text-subtle">{s.reason}</span>
                  </span>
                  <span className="tabular-nums">{formatRupees(s.amount)}</span>
                </li>
              ))}
              {payments.map((p) => (
                <li key={p.id} className="flex justify-between gap-3 py-2">
                  <span>
                    <span className="font-medium">{p.kind === "advance" ? "Advance" : "Salary paid"}</span> ·{" "}
                    {formatDate(p.pay_date)}
                    <span className="block text-subtle">
                      {p.note ? `${p.note} · ` : ""}by @{usernames.get(p.created_by) ?? "unknown"}
                    </span>
                  </span>
                  <span className="flex items-start gap-3">
                    <span className="tabular-nums">{formatRupees(p.amount)}</span>
                    <form action={deleteDriverPayment}>
                      <input type="hidden" name="id" value={p.id} />
                      <button className="text-xs font-medium text-bad-fg hover:underline">Remove</button>
                    </form>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-line bg-surface shadow-sm shadow-black/20 p-4">
          <h2 className="mb-3 font-semibold">Driver details</h2>
          <ActionForm action={updateDriver.bind(null, id)} submitLabel="Save details">
            <Field label="Van" hint="Moving a driver keeps their past entries on this van.">
              <select name="fleet_id" defaultValue={fleetId} className={inputClass}>
                {fleets.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                    {f.active ? "" : " (inactive)"}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Shift">
              <select name="shift" defaultValue={driver.shift!} className={inputClass}>
                <option value="day">Day</option>
                <option value="night">Night</option>
              </select>
            </Field>
            <Field label="Monthly salary (₹)">
              <input
                name="monthly_salary"
                type="number"
                min="1"
                required
                defaultValue={driver.monthly_salary ?? undefined}
                className={inputClass}
              />
            </Field>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="active" defaultChecked={driver.active} className="h-4 w-4" />
              Active (can log in)
            </label>
          </ActionForm>
        </section>

        <section className="rounded-2xl border border-line bg-surface shadow-sm shadow-black/20 p-4">
          <h2 className="mb-3 font-semibold">Reset PIN</h2>
          <ActionForm action={resetDriverPin.bind(null, id)} submitLabel="Set new PIN" resetOnSuccess>
            <Field label="New PIN" hint={`At least ${MIN_PASSWORD_LENGTH} digits`}>
              <input
                name="pin"
                inputMode="numeric"
                minLength={MIN_PASSWORD_LENGTH}
                required
                autoComplete="off"
                className={inputClass}
              />
            </Field>
          </ActionForm>
        </section>
      </div>
    </div>
  );
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <dt className="text-muted">{label}</dt>
      <dd className="tabular-nums">{value}</dd>
    </div>
  );
}
