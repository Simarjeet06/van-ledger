import Link from "next/link";
import { CATEGORY_ICONS, Icon } from "@/components/icons";
import { Pa } from "@/components/pa";
import { requireRole } from "@/lib/auth";
import { CATEGORY_LABELS, CATEGORY_PA, SHIFT_LABELS, SHIFT_PA, type Category } from "@/lib/constants";
import { addDays, formatRupees, todayIST } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";

type Row = { id: string; category: Category; amount: number; entry_date: string; bill_path: string | null; created_at: string };

export default async function DriverHome({ searchParams }: PageProps<"/driver">) {
  const profile = await requireRole("driver");
  const { saved } = await searchParams;
  const today = todayIST();
  const yesterday = addDays(today, -1);

  // Row-level security only returns this driver's own expenses from today and
  // yesterday. Drivers never see payments received; income is for admins only.
  const supabase = await createClient();
  const [{ data: expenses }, { data: fleet }] = await Promise.all([
    supabase
      .from("expenses")
      .select("id, category, amount, entry_date, bill_path, created_at")
      .gte("entry_date", yesterday)
      .order("created_at", { ascending: false }),
    supabase.from("fleets").select("name").eq("id", profile.fleet_id!).maybeSingle(),
  ]);

  const rows = ((expenses ?? []) as Row[]).map((e) => ({ ...e, amount: Number(e.amount) }));
  const groups = [
    { label: "Today", pa: "ਅੱਜ", rows: rows.filter((r) => r.entry_date === today) },
    { label: "Yesterday", pa: "ਕੱਲ੍ਹ", rows: rows.filter((r) => r.entry_date === yesterday) },
  ];
  const last = rows[0];
  const shift = profile.shift!;

  return (
    <div className="flex flex-col gap-4">
      <section className="-mx-4 -mt-6 bg-ink px-5 pt-3 pb-6 text-white">
        <p className="text-[15px] text-ink-fg">
          {fleet?.name ?? "Your van"} · {SHIFT_LABELS[shift]} <Pa>{SHIFT_PA[shift]}</Pa>
        </p>
        <h1 className="mt-2 font-display text-4xl leading-tight font-bold tracking-tight">
          Hello, {profile.full_name.split(" ")[0]}
        </h1>
        <Pa className="mt-1 block text-xl text-ink-fg">ਸਤ ਸ੍ਰੀ ਅਕਾਲ</Pa>
      </section>

      {saved && last && (
        <p role="status" className="flex items-center gap-3 rounded-2xl bg-good-soft px-4 py-3 text-lg font-bold text-good-fg">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-good text-white">
            <Icon name="check" size={22} strokeWidth={3} />
          </span>
          <span>
            Saved {formatRupees(last.amount)} {CATEGORY_LABELS[last.category].toLowerCase()}
            <Pa className="block text-base">ਸੇਵ ਹੋ ਗਿਆ</Pa>
          </span>
        </p>
      )}

      <Link
        href="/driver/expense"
        className="flex min-h-32 items-center gap-4 rounded-3xl bg-bad px-5 py-5 text-white shadow-lg shadow-bad/25 transition active:scale-[0.98] active:bg-bad-hover"
      >
        <span aria-hidden="true" className="grid h-18 w-18 shrink-0 place-items-center rounded-full bg-white text-5xl leading-none font-semibold text-bad">
          +
        </span>
        <span>
          <span className="block text-[26px] leading-tight font-bold">Add expense</span>
          <Pa className="block text-[21px] font-bold">ਖ਼ਰਚਾ ਲਿਖੋ</Pa>
        </span>
      </Link>

      {groups.map((g) => (
        <section key={g.label}>
          <h2 className="text-lg font-bold">
            {g.label} <Pa className="text-muted">{g.pa}</Pa>
          </h2>
          {g.rows.length === 0 ? (
            <p className="py-3 text-muted">
              Nothing written yet. <Pa>ਅਜੇ ਕੁਝ ਨਹੀਂ ਲਿਖਿਆ।</Pa>
            </p>
          ) : (
            <ul className="divide-y divide-line">
              {g.rows.map((r) => (
                <li key={r.id} className="flex items-center gap-3 py-3">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-bad-soft text-bad-fg">
                    <Icon name={CATEGORY_ICONS[r.category]} size={26} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-bold">
                      {CATEGORY_LABELS[r.category]} <Pa className="text-muted">{CATEGORY_PA[r.category]}</Pa>
                    </p>
                    <p className="text-[15px] text-muted">{r.bill_path ? "Bill photo ✓" : "No bill photo"}</p>
                  </div>
                  <span className="shrink-0 text-xl font-bold whitespace-nowrap text-bad-fg tabular-nums">
                    {formatRupees(r.amount)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}

      <p className="flex items-center gap-3 rounded-2xl border-2 border-ink px-4 py-3 text-ink">
        <Icon name="phone" size={26} />
        <span>
          <span className="block font-bold">Made a mistake? Tell the owner.</span>
          <Pa className="block text-[15px] text-muted">ਗਲਤੀ ਹੋ ਗਈ? ਮਾਲਕ ਨੂੰ ਦੱਸੋ।</Pa>
        </span>
      </p>
    </div>
  );
}
