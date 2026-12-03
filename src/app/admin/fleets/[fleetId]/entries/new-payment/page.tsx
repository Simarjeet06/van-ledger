import Link from "next/link";
import { PaymentForm } from "@/components/payment-form";
import { requireRole } from "@/lib/auth";
import { fleetPath } from "@/lib/data";
import { addDays, todayIST } from "@/lib/dates";
import { addPayment } from "@/lib/entry-actions";

export default async function NewPaymentPage({ params }: PageProps<"/admin/fleets/[fleetId]/entries/new-payment">) {
  await requireRole("admin");
  const { fleetId } = await params;
  const base = fleetPath(fleetId);
  const today = todayIST();
  return (
    <div className="mx-auto max-w-md space-y-4">
      <Link href={`${base}/entries`} className="text-sm font-medium text-accent-fg">
        ← Entries
      </Link>
      <h1 className="text-xl font-semibold">Add payment received</h1>
      <PaymentForm action={addPayment.bind(null, fleetId)} isAdmin today={today} yesterday={addDays(today, -1)} />
    </div>
  );
}
