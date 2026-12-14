import Link from "next/link";
import { Pa } from "@/components/pa";
import { ExpenseForm } from "@/components/expense-form";
import { requireRole } from "@/lib/auth";
import { fleetPath, getProfiles } from "@/lib/data";
import { addDays, todayIST } from "@/lib/dates";
import { addExpense } from "@/lib/entry-actions";

export default async function NewExpensePage({ params }: PageProps<"/admin/fleets/[fleetId]/entries/new-expense">) {
  await requireRole("admin");
  const { fleetId } = await params;
  const base = fleetPath(fleetId);
  const today = todayIST();
  const drivers = (await getProfiles()).filter((p) => p.role === "driver" && p.fleet_id === fleetId);
  return (
    <div className="mx-auto max-w-md space-y-4">
      <Link href={`${base}/entries`} className="inline-flex min-h-11 items-center font-semibold text-accent">
        ← Back
      </Link>
      <h1 className="font-display text-3xl font-bold tracking-tight">Add expense <Pa className="text-[0.7em] text-muted">ਖ਼ਰਚਾ ਲਿਖੋ</Pa></h1>
      <ExpenseForm
        action={addExpense.bind(null, fleetId)}
        isAdmin
        today={today}
        yesterday={addDays(today, -1)}
        drivers={drivers.map((d) => ({ id: d.id, full_name: d.full_name, shift: d.shift! }))}
      />
    </div>
  );
}
