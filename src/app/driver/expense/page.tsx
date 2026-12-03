import Link from "next/link";
import { ExpenseForm } from "@/components/expense-form";
import { requireRole } from "@/lib/auth";
import { addDays, todayIST } from "@/lib/dates";
import { addExpense } from "@/lib/entry-actions";

export default async function DriverExpensePage() {
  await requireRole("driver");
  const today = todayIST();
  return (
    <div className="space-y-4">
      <Link href="/driver" className="text-sm font-medium text-accent-fg">
        ← Back
      </Link>
      <h1 className="text-xl font-semibold">Add expense</h1>
      <ExpenseForm action={addExpense.bind(null, null)} isAdmin={false} today={today} yesterday={addDays(today, -1)} />
    </div>
  );
}
