import Link from "next/link";
import { Pa } from "@/components/pa";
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
      <Link href={`${base}/entries`} className="inline-flex min-h-11 items-center font-semibold text-accent">
        ← All entries
      </Link>
      <h1 className="font-display text-3xl font-bold tracking-tight">Fix money came in <Pa className="text-[0.7em] text-muted">ਐਂਟਰੀ ਠੀਕ ਕਰੋ</Pa></h1>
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
