import Link from "next/link";
import { ExpenseForm } from "@/components/expense-form";
import { requireRole } from "@/lib/auth";
import { getProfiles } from "@/lib/data";
import { addDays, todayIST } from "@/lib/dates";
import { addExpense } from "@/lib/entry-actions";

export default async function NewExpensePage() {
  await requireRole("admin");
  const today = todayIST();
  const drivers = (await getProfiles()).filter((p) => p.role === "driver");
  return (
    <div className="mx-auto max-w-md space-y-4">
      <Link href="/admin/entries" className="text-sm font-medium text-accent-fg">
        ← Entries
      </Link>
      <h1 className="text-xl font-semibold">Add expense</h1>
      <ExpenseForm
        action={addExpense}
        isAdmin
        today={today}
        yesterday={addDays(today, -1)}
        drivers={drivers.map((d) => ({ id: d.id, full_name: d.full_name, shift: d.shift! }))}
      />
    </div>
  );
}
