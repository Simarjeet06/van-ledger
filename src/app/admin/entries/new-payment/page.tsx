import Link from "next/link";
import { PaymentForm } from "@/components/payment-form";
import { requireRole } from "@/lib/auth";
import { addDays, todayIST } from "@/lib/dates";
import { addPayment } from "@/lib/entry-actions";

export default async function NewPaymentPage() {
  await requireRole("admin");
  const today = todayIST();
  return (
    <div className="mx-auto max-w-md space-y-4">
      <Link href="/admin/entries" className="text-sm font-medium text-accent-fg">
        ← Entries
      </Link>
      <h1 className="text-xl font-semibold">Add payment received</h1>
      <PaymentForm action={addPayment} isAdmin today={today} yesterday={addDays(today, -1)} />
    </div>
  );
}
