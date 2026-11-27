import Link from "next/link";
import { notFound } from "next/navigation";
import { ExpenseForm } from "@/components/expense-form";
import { requireRole } from "@/lib/auth";
import { getProfiles, signBillUrls, type Expense } from "@/lib/data";
import { addDays, todayIST } from "@/lib/dates";
import { updateExpense } from "@/lib/entry-actions";
import { createClient } from "@/lib/supabase/server";

export default async function EditExpensePage({ params }: PageProps<"/admin/entries/expense/[id]">) {
  await requireRole("admin");
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase.from("expenses").select("*").eq("id", id).maybeSingle<Expense>();
  if (!data) notFound();

  const today = todayIST();
  const drivers = (await getProfiles()).filter((p) => p.role === "driver");
  const bill = (await signBillUrls([data.bill_path])).get(data.bill_path ?? "");

  return (
    <div className="mx-auto max-w-md space-y-4">
      <Link href="/admin/entries" className="text-sm font-medium text-accent-fg">
        ← Entries
      </Link>
      <h1 className="text-xl font-semibold">Edit expense</h1>
      {bill && (
        <a href={bill} target="_blank" rel="noreferrer" className="block text-sm font-medium text-accent-fg underline">
          View current bill photo
        </a>
      )}
      <ExpenseForm
        action={updateExpense.bind(null, id)}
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
