import Link from "next/link";
import { ShiftChoice } from "@/components/shift-choice";
import { Pa } from "@/components/pa";
import { ActionForm } from "@/components/action-form";
import { Field, inputClass } from "@/components/ui";
import { requireRole } from "@/lib/auth";
import { MIN_PASSWORD_LENGTH, SHIFT_LABELS } from "@/lib/constants";
import { fleetPath, getMonthEntries, getProfiles } from "@/lib/data";
import { currentMonth, formatMonth, formatRupees } from "@/lib/dates";
import { driverBalances } from "@/lib/summary";
import { createDriver } from "@/app/admin/actions";

export default async function DriversPage({ params }: PageProps<"/admin/fleets/[fleetId]/drivers">) {
  await requireRole("admin");
  const { fleetId } = await params;
  const base = fleetPath(fleetId);
  const month = currentMonth();
  const [profiles, entries] = await Promise.all([getProfiles(), getMonthEntries(month, fleetId)]);
  const drivers = profiles.filter((p) => p.role === "driver" && p.fleet_id === fleetId);
  const balances = driverBalances(drivers, entries.expenses, entries.driverPayments);

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
      <section className="space-y-3">
        <h2 className="text-xl font-bold">Drivers <Pa className="text-muted">ਡਰਾਈਵਰ</Pa></h2>
        {balances.length === 0 ? (
          <p className="rounded-xl border border-dashed border-line-strong bg-surface px-4 py-8 text-center text-subtle">
            No drivers on this van yet. Add one using the form.
          </p>
        ) : (
          <ul className="divide-y divide-line rounded-xl border border-line bg-surface">
            {balances.map((b) => (
              <li key={b.driver.id}>
                <Link
                  href={`${base}/drivers/${b.driver.id}`}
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
                    <p className="text-lg font-bold tabular-nums">{formatRupees(b.remaining)} to pay</p>
                    <p className="text-subtle">{formatMonth(month)}</p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="h-fit rounded-2xl border border-line bg-surface p-4">
        <h2 className="mb-3 text-xl font-bold">Add a driver <Pa className="text-muted">ਨਵਾਂ ਡਰਾਈਵਰ</Pa></h2>
        <ActionForm action={createDriver.bind(null, fleetId)} submitLabel="Create driver login" resetOnSuccess>
          <Field label="Full name" pa="ਪੂਰਾ ਨਾਮ">
            <input name="full_name" required className={inputClass} />
          </Field>
          <Field label="Mobile number" pa="ਮੋਬਾਈਲ ਨੰਬਰ" hint="The driver logs in with this number">
            <input name="phone" type="tel" inputMode="numeric" required className={inputClass} />
          </Field>
          <Field label="Username" hint="Shown on their entries, e.g. gurpreet_day">
            <input name="username" required autoCapitalize="none" className={inputClass} />
          </Field>
          <Field group label="Shift" pa="ਸ਼ਿਫਟ">
            <ShiftChoice options={["day", "night"]} />
          </Field>
          <Field label="Monthly salary (₹)" pa="ਮਹੀਨੇ ਦੀ ਤਨਖ਼ਾਹ">
            <input name="monthly_salary" type="number" min="1" required className={inputClass} />
          </Field>
          <Field label="PIN" pa="ਪਿੰਨ" hint={`At least ${MIN_PASSWORD_LENGTH} digits. Tell it to the driver.`}>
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
