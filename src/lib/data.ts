import "server-only";
import { cache } from "react";
import type { Profile } from "./auth";
import type { Category, EntryShift, Shift } from "./constants";
import { monthRange } from "./dates";
import { createClient } from "./supabase/server";

export type Fleet = {
  id: string;
  name: string;
  reg_number: string | null;
  vehicle: string | null;
  route: string | null;
  notes: string | null;
  active: boolean;
  created_at: string;
};

export type Expense = {
  id: string;
  fleet_id: string;
  entry_date: string;
  shift: EntryShift;
  category: Category;
  amount: number;
  reason: string;
  odometer_km: number | null;
  bill_path: string | null;
  driver_id: string | null;
  fixed_cost_id: string | null;
  created_by: string;
  created_at: string;
  updated_by: string | null;
  updated_at: string | null;
};

export type Payment = {
  id: string;
  fleet_id: string;
  entry_date: string;
  period_from: string;
  period_to: string;
  shift: Shift;
  amount: number;
  payer: string;
  note: string | null;
  bill_path: string | null;
  created_by: string;
  created_at: string;
  updated_by: string | null;
  updated_at: string | null;
};

export type DriverPayment = {
  id: string;
  driver_id: string;
  pay_date: string;
  kind: "advance" | "salary";
  amount: number;
  note: string | null;
  created_by: string;
  created_at: string;
};

// Postgres numeric comes back as a string; turn amounts into numbers.
function withNumbers<T extends { amount: unknown }>(rows: T[] | null): (T & { amount: number })[] {
  return (rows ?? []).map((r) => ({ ...r, amount: Number(r.amount) }));
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string): boolean {
  return UUID_RE.test(value);
}

// Links inside one fleet's admin pages.
export function fleetPath(fleetId: string): string {
  return `/admin/fleets/${fleetId}`;
}

export async function getFleets(): Promise<Fleet[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("fleets").select("*").order("created_at");
  return (data ?? []) as Fleet[];
}

// One fleet, or null if the id is not a fleet this user can see. Cached per request.
export const getFleet = cache(async (fleetId: string): Promise<Fleet | null> => {
  if (!isUuid(fleetId)) return null;
  const supabase = await createClient();
  const { data } = await supabase.from("fleets").select("*").eq("id", fleetId).maybeSingle();
  return (data as Fleet | null) ?? null;
});

// A month's entries. With a fleet id, only that fleet's expenses and payments;
// without one, every fleet's (for the all-fleets overview).
export async function getMonthEntries(month: string, fleetId: string | null) {
  const { from, to } = monthRange(month);
  const supabase = await createClient();
  let expenseQuery = supabase.from("expenses").select("*").gte("entry_date", from).lte("entry_date", to);
  let paymentQuery = supabase
    .from("payments_received")
    .select("*")
    .gte("entry_date", from)
    .lte("entry_date", to);
  if (fleetId) {
    expenseQuery = expenseQuery.eq("fleet_id", fleetId);
    paymentQuery = paymentQuery.eq("fleet_id", fleetId);
  }
  const [expenses, payments, driverPayments] = await Promise.all([
    expenseQuery.order("entry_date", { ascending: false }).order("created_at", { ascending: false }),
    paymentQuery.order("entry_date", { ascending: false }).order("created_at", { ascending: false }),
    supabase
      .from("driver_payments")
      .select("*")
      .gte("pay_date", from)
      .lte("pay_date", to)
      .order("pay_date", { ascending: false }),
  ]);
  return {
    expenses: withNumbers(expenses.data) as Expense[],
    payments: withNumbers(payments.data) as Payment[],
    driverPayments: withNumbers(driverPayments.data) as DriverPayment[],
  };
}

export async function getProfiles(): Promise<Profile[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("*").order("full_name");
  return (data ?? []).map((p) => ({
    ...p,
    monthly_salary: p.monthly_salary === null ? null : Number(p.monthly_salary),
  })) as Profile[];
}

// Temporary links (1 hour) to view bill photos in the private bucket.
export async function signBillUrls(paths: (string | null)[]): Promise<Map<string, string>> {
  const unique = [...new Set(paths.filter((p): p is string => !!p))];
  const urls = new Map<string, string>();
  if (unique.length === 0) return urls;

  const supabase = await createClient();
  const { data } = await supabase.storage.from("bills").createSignedUrls(unique, 3600);
  for (const item of data ?? []) {
    if (item.path && item.signedUrl) urls.set(item.path, item.signedUrl);
  }
  return urls;
}
