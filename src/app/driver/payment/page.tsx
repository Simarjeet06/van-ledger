import Link from "next/link";
import { PaymentForm } from "@/components/payment-form";
import { requireRole } from "@/lib/auth";
import { addDays, todayIST } from "@/lib/dates";
import { addPayment } from "@/lib/entry-actions";

export default async function DriverPaymentPage() {
  await requireRole("driver");
  const today = todayIST();
  return (
    <div className="space-y-4">
      <Link href="/driver" className="text-sm font-medium text-accent-fg">
        ← Back
      </Link>
      <h1 className="text-xl font-semibold">Payment received</h1>
      <PaymentForm action={addPayment} isAdmin={false} today={today} yesterday={addDays(today, -1)} />
    </div>
  );
}
