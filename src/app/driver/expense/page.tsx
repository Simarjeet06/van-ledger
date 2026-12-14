import Link from "next/link";
import { DriverExpenseForm } from "@/components/driver-expense-form";
import { Icon } from "@/components/icons";
import { Pa } from "@/components/pa";
import { requireRole } from "@/lib/auth";
import { addDays, todayIST } from "@/lib/dates";
import { addExpense } from "@/lib/entry-actions";

export default async function DriverExpensePage() {
  await requireRole("driver");
  const today = todayIST();
  return (
    <div className="flex flex-col gap-5">
      <div className="-mx-4 -mt-6 flex items-center gap-3 bg-ink px-4 pt-1 pb-4 text-white">
        <Link
          href="/driver"
          aria-label="Back"
          className="grid h-13 w-13 shrink-0 place-items-center rounded-2xl bg-white/12"
        >
          <Icon name="back" size={26} strokeWidth={2.6} />
        </Link>
        <div>
          <h1 className="font-display text-[26px] leading-tight font-bold">Add expense</h1>
          <Pa className="block text-lg text-ink-fg">ਖ਼ਰਚਾ ਲਿਖੋ</Pa>
        </div>
      </div>
      <DriverExpenseForm action={addExpense.bind(null, null)} today={today} yesterday={addDays(today, -1)} />
    </div>
  );
}
