import Link from "next/link";
import { Pa } from "@/components/pa";
import { notFound } from "next/navigation";
import { ExpenseForm } from "@/components/expense-form";
import { requireRole } from "@/lib/auth";
import { fleetPath, getProfiles, signBillUrls, type Expense } from "@/lib/data";
import { addDays, todayIST } from "@/lib/dates";
import { updateExpense } from "@/lib/entry-actions";
import { createClient } from "@/lib/supabase/server";

export default async function EditExpensePage({ params }: PageProps<"/admin/fleets/[fleetId]/entries/expense/[id]">) {
  await requireRole("admin");
  const { fleetId, id } = await params;
  const base = fleetPath(fleetId);
  const supabase = await createClient();
  const { data } = await supabase.from("expenses").select("*").eq("id", id).eq("fleet_id", fleetId).maybeSingle<Expense>();
  if (!data) notFound();

  const today = todayIST();
  const drivers = (await getProfiles()).filter((p) => p.role === "driver" && p.fleet_id === fleetId);
  const bill = (await signBillUrls([data.bill_path])).get(data.bill_path ?? "");

  return (
    <div className="mx-auto max-w-md space-y-4">
      <Link href={`${base}/entries`} className="inline-flex min-h-11 items-center font-semibold text-accent">
        ← All entries
      </Link>
      <h1 className="font-display text-3xl font-bold tracking-tight">Fix expense <Pa className="text-[0.7em] text-muted">ਖ਼ਰਚਾ ਠੀਕ ਕਰੋ</Pa></h1>
      {bill && (
        <a href={bill} target="_blank" rel="noreferrer" className="block text-sm font-medium text-accent-fg underline">
          View current bill photo
        </a>
      )}
      <ExpenseForm
        action={updateExpense.bind(null, fleetId, id)}
        isAdmin
        today={today}
        yesterday={addDays(today, -1)}
        drivers={drivers.map((d) => ({ id: d.id, full_name: d.full_name, shift: d.shift! }))}
        initial={{ ...data, amount: Number(data.amount) }}
        submitLabel="Save changes"
      />
    </div>
  );
}
