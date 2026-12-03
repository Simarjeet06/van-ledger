import Link from "next/link";
import { notFound } from "next/navigation";
import { PaymentForm } from "@/components/payment-form";
import { requireRole } from "@/lib/auth";
import { fleetPath, signBillUrls, type Payment } from "@/lib/data";
import { addDays, todayIST } from "@/lib/dates";
import { updatePayment } from "@/lib/entry-actions";
import { createClient } from "@/lib/supabase/server";

export default async function EditPaymentPage({ params }: PageProps<"/admin/fleets/[fleetId]/entries/payment/[id]">) {
  await requireRole("admin");
  const { fleetId, id } = await params;
  const base = fleetPath(fleetId);
  const supabase = await createClient();
  const { data } = await supabase
    .from("payments_received")
    .select("*")
    .eq("id", id)
    .eq("fleet_id", fleetId)
    .maybeSingle<Payment>();
  if (!data) notFound();

  const today = todayIST();
  const bill = (await signBillUrls([data.bill_path])).get(data.bill_path ?? "");

  return (
    <div className="mx-auto max-w-md space-y-4">
      <Link href={`${base}/entries`} className="text-sm font-medium text-accent-fg">
        ← Entries
      </Link>
      <h1 className="text-xl font-semibold">Edit payment received</h1>
      {bill && (
        <a href={bill} target="_blank" rel="noreferrer" className="block text-sm font-medium text-accent-fg underline">
          View current receipt photo
        </a>
      )}
      <PaymentForm
        action={updatePayment.bind(null, fleetId, id)}
        isAdmin
        today={today}
        yesterday={addDays(today, -1)}
        initial={{ ...data, amount: Number(data.amount) }}
        submitLabel="Save changes"
      />
    </div>
  );
}
