import Link from "next/link";
import { Pa } from "@/components/pa";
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
      <Link href={`${base}/entries`} className="inline-flex min-h-11 items-center font-semibold text-accent">
        ← Back
      </Link>
      <h1 className="font-display text-3xl font-bold tracking-tight">Money came in <Pa className="text-[0.7em] text-muted">ਪੈਸੇ ਆਏ</Pa></h1>
      <PaymentForm action={addPayment.bind(null, fleetId)} isAdmin today={today} yesterday={addDays(today, -1)} />
    </div>
  );
}
