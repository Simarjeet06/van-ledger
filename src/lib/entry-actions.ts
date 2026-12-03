"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getProfile, type Profile } from "./auth";
import {
  ADMIN_ONLY_CATEGORIES,
  DRIVER_CATEGORIES,
  type Category,
  type EntryShift,
} from "./constants";
import { fleetPath, getFleet } from "./data";
import { addDays, todayIST } from "./dates";
import { createClient } from "./supabase/server";

export type EntryFormState = { error?: string } | undefined;

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function text(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

function parseAmount(raw: string): number | null {
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 && n <= 1_000_000 ? Math.round(n * 100) / 100 : null;
}

// Drivers can enter today or yesterday (night shifts cross midnight).
function driverDateAllowed(date: string): boolean {
  const today = todayIST();
  return date === today || date === addDays(today, -1);
}

// The bill photo was uploaded from the browser; only accept a path inside the
// user's own folder.
function billPath(formData: FormData, profile: Profile): string | null {
  const path = text(formData, "bill_path");
  return path && path.startsWith(`${profile.id}/`) ? path : null;
}

async function signedIn(): Promise<Profile> {
  const profile = await getProfile();
  if (!profile) redirect("/login");
  return profile;
}

async function requireAdminForAction(): Promise<Profile> {
  const profile = await signedIn();
  if (profile.role !== "admin") redirect("/driver");
  return profile;
}

function afterSave(profile: Profile, fleetId: string): never {
  revalidatePath("/", "layout");
  redirect(profile.role === "admin" ? `${fleetPath(fleetId)}/entries` : "/driver?saved=expense");
}

// The fleet an entry belongs to: a driver's own van, or for admins the fleet
// whose pages they are on (checked to exist).
async function entryFleet(profile: Profile, fleetId: string | null): Promise<string | null> {
  if (profile.role === "driver") return profile.fleet_id;
  if (!fleetId) return null;
  return (await getFleet(fleetId))?.id ?? null;
}

// ---------------------------------------------------------------------------
// Expenses
// ---------------------------------------------------------------------------

type ExpenseInput = {
  entry_date: string;
  shift: EntryShift;
  category: Category;
  amount: number;
  reason: string;
  odometer_km: number | null;
  driver_id: string | null;
};

async function readExpense(
  formData: FormData,
  profile: Profile,
  fleetId: string,
): Promise<ExpenseInput | { error: string }> {
  const entry_date = text(formData, "entry_date");
  const category = text(formData, "category") as Category;
  const amount = parseAmount(text(formData, "amount"));
  const reason = text(formData, "reason");
  const odometerRaw = text(formData, "odometer_km");

  if (!DATE_RE.test(entry_date)) return { error: "Choose a date." };
  if (amount === null) return { error: "Enter a valid amount." };
  if (!reason) return { error: "Enter a reason so we know where the money went." };

  const odometer_km = odometerRaw ? Number(odometerRaw) : null;
  if (odometer_km !== null && (!Number.isInteger(odometer_km) || odometer_km < 0))
    return { error: "Odometer must be a whole number of km." };

  if (profile.role === "driver") {
    if (!(DRIVER_CATEGORIES as readonly string[]).includes(category))
      return { error: "Choose a category." };
    if (!driverDateAllowed(entry_date)) return { error: "You can only enter today or yesterday." };
    return {
      entry_date,
      shift: profile.shift!,
      category,
      amount,
      reason,
      odometer_km,
      driver_id: null,
    };
  }

  const allCategories = [...DRIVER_CATEGORIES, ...ADMIN_ONLY_CATEGORIES] as readonly string[];
  if (!allCategories.includes(category)) return { error: "Choose a category." };

  if (category === "substitute") {
    // Charged to the shift the substitute covered, and taken off that regular
    // driver's salary.
    const driver_id = text(formData, "driver_id");
    const supabase = await createClient();
    const { data: driver } = await supabase
      .from("profiles")
      .select("id, shift")
      .eq("id", driver_id)
      .eq("role", "driver")
      .eq("fleet_id", fleetId)
      .maybeSingle();
    if (!driver) return { error: "Choose which driver the substitute replaced." };
    return { entry_date, shift: driver.shift, category, amount, reason, odometer_km, driver_id };
  }

  const shift = text(formData, "shift") as EntryShift;
  if (!["day", "night", "common"].includes(shift)) return { error: "Choose a shift." };
  return { entry_date, shift, category, amount, reason, odometer_km, driver_id: null };
}

// Drivers call this with fleetId null; their own van is used.
export async function addExpense(
  fleetId: string | null,
  _: EntryFormState,
  formData: FormData,
): Promise<EntryFormState> {
  const profile = await signedIn();
  const fleet = await entryFleet(profile, fleetId);
  if (!fleet) return { error: "This van was not found." };
  const input = await readExpense(formData, profile, fleet);
  if ("error" in input) return input;

  const supabase = await createClient();
  const { error } = await supabase.from("expenses").insert({
    ...input,
    fleet_id: fleet,
    bill_path: billPath(formData, profile),
    created_by: profile.id,
  });
  if (error) return { error: "Could not save. Please try again." };
  afterSave(profile, fleet);
}

export async function updateExpense(
  fleetId: string,
  id: string,
  _: EntryFormState,
  formData: FormData,
): Promise<EntryFormState> {
  const profile = await requireAdminForAction();
  const input = await readExpense(formData, profile, fleetId);
  if ("error" in input) return input;

  const update: Record<string, unknown> = { ...input };
  const newBill = billPath(formData, profile);
  if (newBill) update.bill_path = newBill;

  const supabase = await createClient();
  const { error } = await supabase
    .from("expenses")
    .update(update)
    .eq("id", id)
    .eq("fleet_id", fleetId);
  if (error) return { error: "Could not save. Please try again." };
  afterSave(profile, fleetId);
}

// ---------------------------------------------------------------------------
// Payments received
// ---------------------------------------------------------------------------

type PaymentInput = {
  entry_date: string;
  period_from: string;
  period_to: string;
  shift: "day" | "night";
  amount: number;
  payer: string;
  note: string | null;
};

// Payments received are entered by admins only.
function readPayment(formData: FormData): PaymentInput | { error: string } {
  const entry_date = text(formData, "entry_date");
  const period_from = text(formData, "period_from") || entry_date;
  const period_to = text(formData, "period_to") || entry_date;
  const amount = parseAmount(text(formData, "amount"));
  const payer = text(formData, "payer");
  const note = text(formData, "note") || null;

  if (![entry_date, period_from, period_to].every((d) => DATE_RE.test(d)))
    return { error: "Choose the dates." };
  if (period_from > period_to) return { error: "'From' date must be before 'To' date." };
  if (amount === null) return { error: "Enter a valid amount." };
  if (!payer) return { error: "Enter who paid." };

  const shift = text(formData, "shift");
  if (shift !== "day" && shift !== "night") return { error: "Choose Day or Night shift." };
  return { entry_date, period_from, period_to, shift, amount, payer, note };
}

export async function addPayment(
  fleetId: string,
  _: EntryFormState,
  formData: FormData,
): Promise<EntryFormState> {
  const profile = await requireAdminForAction();
  const fleet = await entryFleet(profile, fleetId);
  if (!fleet) return { error: "This van was not found." };
  const input = readPayment(formData);
  if ("error" in input) return input;

  const supabase = await createClient();
  const { error } = await supabase.from("payments_received").insert({
    ...input,
    fleet_id: fleet,
    bill_path: billPath(formData, profile),
    created_by: profile.id,
  });
  if (error) return { error: "Could not save. Please try again." };
  afterSave(profile, fleet);
}

export async function updatePayment(
  fleetId: string,
  id: string,
  _: EntryFormState,
  formData: FormData,
): Promise<EntryFormState> {
  const profile = await requireAdminForAction();
  const input = readPayment(formData);
  if ("error" in input) return input;

  const update: Record<string, unknown> = { ...input };
  const newBill = billPath(formData, profile);
  if (newBill) update.bill_path = newBill;

  const supabase = await createClient();
  const { error } = await supabase
    .from("payments_received")
    .update(update)
    .eq("id", id)
    .eq("fleet_id", fleetId);
  if (error) return { error: "Could not save. Please try again." };
  afterSave(profile, fleetId);
}

// ---------------------------------------------------------------------------
// Delete (admins only). The audit log keeps a copy of the deleted row.
// ---------------------------------------------------------------------------

export async function deleteEntry(formData: FormData) {
  await requireAdminForAction();
  const kind = text(formData, "kind");
  const id = text(formData, "id");
  const fleetId = text(formData, "fleet_id");
  const table = kind === "payment" ? "payments_received" : "expenses";

  const supabase = await createClient();
  await supabase.from(table).delete().eq("id", id).eq("fleet_id", fleetId);
  // The bill photo is kept in storage so the record can still be checked later.
  revalidatePath("/", "layout");
  redirect(`${fleetPath(fleetId)}/entries`);
}
