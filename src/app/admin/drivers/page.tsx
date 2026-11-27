import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { Field, inputClass } from "@/components/ui";
import { requireRole } from "@/lib/auth";
import { MIN_PASSWORD_LENGTH, SHIFT_LABELS } from "@/lib/constants";
import { getMonthEntries, getProfiles } from "@/lib/data";
import { currentMonth, formatMonth, formatRupees } from "@/lib/dates";
import { driverBalances } from "@/lib/summary";
import { createDriver } from "../actions";

export default async function DriversPage() {
  await requireRole("admin");
  const month = currentMonth();
  const [profiles, entries] = await Promise.all([getProfiles(), getMonthEntries(month)]);
  const drivers = profiles.filter((p) => p.role === "driver");
  const balances = driverBalances(drivers, entries.expenses, entries.driverPayments);
  const admins = profiles.filter((p) => p.role === "admin");

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
      <section className="space-y-3">
        <h1 className="text-xl font-semibold">Drivers</h1>
        {balances.length === 0 ? (
          <p className="rounded-xl border border-dashed border-line-strong bg-surface px-4 py-8 text-center text-subtle">
            No drivers yet. Add one using the form.
          </p>
        ) : (
          <ul className="divide-y divide-line rounded-xl border border-line bg-surface">
            {balances.map((b) => (
              <li key={b.driver.id}>
                <Link
                  href={`/admin/drivers/${b.driver.id}`}
                  className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-raised"
                >
                  <div>
                    <p className="font-medium">
                      {b.driver.full_name}{" "}
                      {!b.driver.active && (
                        <span className="rounded bg-line-strong px-1.5 py-0.5 text-xs">Inactive</span>
                      )}
                    </p>
                    <p className="text-sm text-muted">
                      @{b.driver.username} · {SHIFT_LABELS[b.driver.shift!]} shift · {b.driver.phone}
                    </p>
                  </div>
                  <div className="text-right text-sm">
                    <p className="font-semibold tabular-nums">{formatRupees(b.remaining)} left</p>
                    <p className="text-subtle">{formatMonth(month)}</p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}

        <h2 className="pt-4 font-semibold">Admins</h2>
        <ul className="divide-y divide-line rounded-xl border border-line bg-surface text-sm">
          {admins.map((a) => (
            <li key={a.id} className="px-4 py-2">
              {a.full_name} · @{a.username} · {a.phone}
            </li>
          ))}
        </ul>
      </section>

      <section className="h-fit rounded-2xl border border-line bg-surface shadow-sm shadow-black/20 p-4">
        <h2 className="mb-3 font-semibold">Add a driver</h2>
        <ActionForm action={createDriver} submitLabel="Create driver login" resetOnSuccess>
          <Field label="Full name">
            <input name="full_name" required className={inputClass} />
          </Field>
          <Field label="Mobile number" hint="The driver logs in with this number">
            <input name="phone" type="tel" inputMode="numeric" required className={inputClass} />
          </Field>
          <Field label="Username" hint="Shown on their entries, e.g. gurpreet_day">
            <input name="username" required autoCapitalize="none" className={inputClass} />
          </Field>
          <Field label="Shift">
            <select name="shift" required defaultValue="" className={inputClass}>
              <option value="" disabled>
                Choose…
              </option>
              <option value="day">Day</option>
              <option value="night">Night</option>
            </select>
          </Field>
          <Field label="Monthly salary (₹)">
            <input name="monthly_salary" type="number" min="1" required className={inputClass} />
          </Field>
          <Field label="PIN" hint={`At least ${MIN_PASSWORD_LENGTH} digits. Tell it to the driver.`}>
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
  );
}
