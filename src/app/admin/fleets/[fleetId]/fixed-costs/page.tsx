import { ActionForm } from "@/components/action-form";
import { Pa } from "@/components/pa";
import { Field, inputClass } from "@/components/ui";
import { requireRole } from "@/lib/auth";
import { CATEGORY_LABELS, FIXED_COST_CATEGORIES } from "@/lib/constants";
import { currentMonth, formatMonth, formatRupees, monthRange } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";
import { addFixedCost, postFixedCosts, toggleFixedCost } from "@/app/admin/actions";

type FixedCost = {
  id: string;
  name: string;
  category: (typeof FIXED_COST_CATEGORIES)[number];
  amount: number;
  due_day: number;
  active: boolean;
};

export default async function FixedCostsPage({ params }: PageProps<"/admin/fleets/[fleetId]/fixed-costs">) {
  await requireRole("admin");
  const { fleetId } = await params;
  const month = currentMonth();
  const { from, to } = monthRange(month);

  const supabase = await createClient();
  const [{ data: costs }, { data: posted }] = await Promise.all([
    supabase.from("fixed_costs").select("*").eq("fleet_id", fleetId).order("due_day"),
    supabase
      .from("expenses")
      .select("fixed_cost_id")
      .eq("fleet_id", fleetId)
      .not("fixed_cost_id", "is", null)
      .gte("entry_date", from)
      .lte("entry_date", to),
  ]);
  const postedIds = new Set((posted ?? []).map((p) => p.fixed_cost_id));
  const list = (costs ?? []) as FixedCost[];
  const pending = list.filter((c) => c.active && !postedIds.has(c.id));

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
      <section className="space-y-4">
        <h2 className="text-xl font-bold">Monthly bills <Pa className="text-muted">ਮਹੀਨੇ ਦੇ ਬਿੱਲ</Pa></h2>
        <p className="text-sm text-muted">
          Monthly costs like the van EMI. Add them to the month&apos;s expenses (under Van bills) with one
          tap.
        </p>

        <div className="rounded-2xl border border-line bg-surface p-4">
          {!list.some((c) => c.active) ? (
            <p className="text-sm text-muted">
              No fixed costs yet. Add the van EMI, insurance and other monthly costs using the form.
            </p>
          ) : pending.length > 0 ? (
            <form action={postFixedCosts} className="flex flex-wrap items-center justify-between gap-3">
              <input type="hidden" name="month" value={month} />
              <input type="hidden" name="fleet_id" value={fleetId} />
              <p className="text-sm">
                <span className="font-semibold">{pending.length}</span> not yet added for{" "}
                {formatMonth(month)} (
                {formatRupees(pending.reduce((s, c) => s + Number(c.amount), 0))})
              </p>
              <button className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white">
                Add to {formatMonth(month)}
              </button>
            </form>
          ) : (
            <p className="text-sm text-good-fg">✓ All fixed costs are added for {formatMonth(month)}.</p>
          )}
        </div>

        {list.length > 0 && (
          <ul className="divide-y divide-line rounded-xl border border-line bg-surface">
            {list.map((c) => (
              <li key={c.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <div className={c.active ? "" : "opacity-50"}>
                  <p className="font-medium">{c.name}</p>
                  <p className="text-sm text-muted">
                    {CATEGORY_LABELS[c.category]} · due on day {c.due_day} ·{" "}
                    {postedIds.has(c.id) ? "added this month" : "not added this month"}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-semibold tabular-nums">{formatRupees(Number(c.amount))}</span>
                  <form action={toggleFixedCost}>
                    <input type="hidden" name="id" value={c.id} />
                    <input type="hidden" name="active" value={String(!c.active)} />
                    <button className="text-xs font-medium text-accent-fg hover:underline">
                      {c.active ? "Stop" : "Restart"}
                    </button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="h-fit rounded-2xl border border-line bg-surface p-4">
        <h2 className="mb-3 text-xl font-bold">Add a monthly bill</h2>
        <ActionForm action={addFixedCost.bind(null, fleetId)} submitLabel="Add" resetOnSuccess>
          <Field label="Name">
            <input name="name" required placeholder="Van EMI" className={inputClass} />
          </Field>
          <Field label="Category">
            <select name="category" required defaultValue="emi" className={inputClass}>
              {FIXED_COST_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {CATEGORY_LABELS[c]}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Amount per month (₹)">
            <input name="amount" type="number" min="1" step="0.01" required className={inputClass} />
          </Field>
          <Field label="Due on day of month" hint="1 to 28">
            <input name="due_day" type="number" min="1" max="28" required className={inputClass} />
          </Field>
        </ActionForm>
      </section>
    </div>
  );
}
