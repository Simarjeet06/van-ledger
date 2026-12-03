"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getProfile } from "@/lib/auth";
import { FIXED_COST_CATEGORIES, MIN_PASSWORD_LENGTH } from "@/lib/constants";
import { getFleet } from "@/lib/data";
import { isValidMonth } from "@/lib/dates";
import { normalizePhone, phoneToAuthEmail } from "@/lib/phone";
import { createAdminClient, createClient } from "@/lib/supabase/server";

export type ActionState = { error?: string; ok?: string } | undefined;

async function requireAdmin() {
  const profile = await getProfile();
  if (!profile || profile.role !== "admin") redirect("/login");
  return profile;
}

function text(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

function amountOf(raw: string): number | null {
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 && n <= 1_000_000 ? Math.round(n * 100) / 100 : null;
}

// ---------------------------------------------------------------------------
// Drivers
// ---------------------------------------------------------------------------

export async function createDriver(
  fleetId: string,
  _: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireAdmin();
  if (!(await getFleet(fleetId))) return { error: "This van was not found." };
  const phone = normalizePhone(text(formData, "phone"));
  const fullName = text(formData, "full_name");
  const username = text(formData, "username").toLowerCase();
  const shift = text(formData, "shift");
  const salary = amountOf(text(formData, "monthly_salary"));
  const pin = text(formData, "pin");

  if (!phone) return { error: "Enter a valid 10-digit mobile number." };
  if (!fullName) return { error: "Enter the driver's name." };
  if (!/^[a-z0-9_]{3,30}$/.test(username))
    return { error: "Username must be 3–30 characters: letters, numbers or _." };
  if (shift !== "day" && shift !== "night") return { error: "Choose Day or Night shift." };
  if (salary === null) return { error: "Enter the monthly salary." };
  if (pin.length < MIN_PASSWORD_LENGTH)
    return { error: `PIN must be at least ${MIN_PASSWORD_LENGTH} digits.` };

  const admin = createAdminClient();
  const { data: existing } = await admin
    .from("profiles")
    .select("id")
    .or(`phone.eq.${phone},username.eq.${username}`);
  if (existing && existing.length > 0)
    return { error: "This phone number or username is already in use." };

  const { data: created, error } = await admin.auth.admin.createUser({
    email: phoneToAuthEmail(phone),
    password: pin,
    email_confirm: true,
  });
  if (error || !created.user) return { error: "Could not create the login. Please try again." };

  // Inserted with the admin's session so the audit log records who added the driver.
  const supabase = await createClient();
  const { error: profileError } = await supabase.from("profiles").insert({
    id: created.user.id,
    username,
    full_name: fullName,
    phone,
    role: "driver",
    shift,
    monthly_salary: salary,
    fleet_id: fleetId,
  });
  if (profileError) {
    await admin.auth.admin.deleteUser(created.user.id);
    return { error: "Could not save the driver. Please try again." };
  }

  revalidatePath("/admin", "layout");
  return { ok: `${fullName} can now log in with ${phone} and the PIN you set.` };
}

export async function updateDriver(
  id: string,
  _: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireAdmin();
  const shift = text(formData, "shift");
  const salary = amountOf(text(formData, "monthly_salary"));
  const active = formData.get("active") === "on";
  const fleetId = text(formData, "fleet_id");
  if (shift !== "day" && shift !== "night") return { error: "Choose Day or Night shift." };
  if (salary === null) return { error: "Enter the monthly salary." };
  // Moving a driver to another van: past entries stay with the van they were made on.
  if (!(await getFleet(fleetId))) return { error: "Choose a van." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ shift, monthly_salary: salary, active, fleet_id: fleetId })
    .eq("id", id)
    .eq("role", "driver");
  if (error) return { error: "Could not save. Please try again." };

  revalidatePath("/admin", "layout");
  return { ok: "Saved." };
}

export async function resetDriverPin(
  id: string,
  _: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireAdmin();
  const pin = text(formData, "pin");
  if (pin.length < MIN_PASSWORD_LENGTH)
    return { error: `PIN must be at least ${MIN_PASSWORD_LENGTH} digits.` };

  // Only drivers' PINs can be reset here; admins manage their own passwords.
  const supabase = await createClient();
  const { data: driver } = await supabase
    .from("profiles")
    .select("id")
    .eq("id", id)
    .eq("role", "driver")
    .maybeSingle();
  if (!driver) return { error: "Driver not found." };

  const { error } = await createAdminClient().auth.admin.updateUserById(id, { password: pin });
  if (error) return { error: "Could not reset the PIN. Please try again." };
  return { ok: "PIN changed. Tell the driver the new PIN." };
}

// ---------------------------------------------------------------------------
// Advances and salary payments
// ---------------------------------------------------------------------------

export async function addDriverPayment(
  driverId: string,
  _: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireAdmin();
  const kind = text(formData, "kind");
  const payDate = text(formData, "pay_date");
  const amount = amountOf(text(formData, "amount"));
  const note = text(formData, "note") || null;

  if (kind !== "advance" && kind !== "salary") return { error: "Choose advance or salary." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(payDate)) return { error: "Choose a date." };
  if (amount === null) return { error: "Enter a valid amount." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("driver_payments")
    .insert({ driver_id: driverId, kind, pay_date: payDate, amount, note });
  if (error) return { error: "Could not save. Please try again." };

  revalidatePath("/admin", "layout");
  return { ok: "Saved." };
}

export async function deleteDriverPayment(formData: FormData) {
  await requireAdmin();
  const supabase = await createClient();
  await supabase.from("driver_payments").delete().eq("id", text(formData, "id"));
  revalidatePath("/admin", "layout");
}

// ---------------------------------------------------------------------------
// Fixed costs (EMI, insurance…)
// ---------------------------------------------------------------------------

export async function addFixedCost(
  fleetId: string,
  _: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireAdmin();
  if (!(await getFleet(fleetId))) return { error: "This van was not found." };
  const name = text(formData, "name");
  const category = text(formData, "category");
  const amount = amountOf(text(formData, "amount"));
  const dueDay = Number(text(formData, "due_day"));

  if (!name) return { error: "Enter a name, e.g. Van EMI." };
  if (!(FIXED_COST_CATEGORIES as readonly string[]).includes(category))
    return { error: "Choose a category." };
  if (amount === null) return { error: "Enter a valid amount." };
  if (!Number.isInteger(dueDay) || dueDay < 1 || dueDay > 28)
    return { error: "Due day must be between 1 and 28." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("fixed_costs")
    .insert({ name, category, amount, due_day: dueDay, fleet_id: fleetId });
  if (error) return { error: "Could not save. Please try again." };

  revalidatePath("/admin", "layout");
  return { ok: "Added." };
}

export async function toggleFixedCost(formData: FormData) {
  await requireAdmin();
  const supabase = await createClient();
  await supabase
    .from("fixed_costs")
    .update({ active: formData.get("active") === "true" })
    .eq("id", text(formData, "id"));
  revalidatePath("/admin", "layout");
}

// Adds each of one van's active fixed costs as a Common expense on its due date
// in the given month. Safe to press twice: a cost already added is skipped.
export async function postFixedCosts(formData: FormData) {
  await requireAdmin();
  const month = text(formData, "month");
  const fleetId = text(formData, "fleet_id");
  if (!isValidMonth(month) || !(await getFleet(fleetId))) return;

  const supabase = await createClient();
  const { data: costs } = await supabase
    .from("fixed_costs")
    .select("*")
    .eq("active", true)
    .eq("fleet_id", fleetId);
  for (const cost of costs ?? []) {
    await supabase.from("expenses").upsert(
      {
        entry_date: `${month}-${String(cost.due_day).padStart(2, "0")}`,
        shift: "common",
        category: cost.category,
        amount: cost.amount,
        reason: cost.name,
        fixed_cost_id: cost.id,
        fleet_id: fleetId,
      },
      { onConflict: "fixed_cost_id,entry_date", ignoreDuplicates: true },
    );
  }
  revalidatePath("/admin", "layout");
}

// ---------------------------------------------------------------------------
// Fleets (one per vehicle)
// ---------------------------------------------------------------------------

type FleetInput = {
  name: string;
  reg_number: string | null;
  vehicle: string | null;
  route: string | null;
  notes: string | null;
};

// Number plates are stored in capitals without spaces or dashes: PB10AB1234.
function readFleet(formData: FormData): FleetInput | { error: string } {
  const name = text(formData, "name");
  const reg = text(formData, "reg_number").toUpperCase().replace(/[\s-]/g, "");
  if (!name || name.length > 40) return { error: "Enter a short name, e.g. Van 2." };
  if (reg && !/^[A-Z0-9]{4,12}$/.test(reg))
    return { error: "Number plate should look like PB 10 AB 1234." };
  return {
    name,
    reg_number: reg || null,
    vehicle: text(formData, "vehicle") || null,
    route: text(formData, "route") || null,
    notes: text(formData, "notes") || null,
  };
}

export async function createFleet(_: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const input = readFleet(formData);
  if ("error" in input) return input;

  const supabase = await createClient();
  const { data, error } = await supabase.from("fleets").insert(input).select("id").single();
  if (error) {
    return {
      error: error.code === "23505" ? "A van with this number plate already exists." : "Could not save. Please try again.",
    };
  }
  revalidatePath("/admin", "layout");
  redirect(`/admin/fleets/${data.id}`);
}

export async function updateFleet(
  fleetId: string,
  _: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireAdmin();
  const input = readFleet(formData);
  if ("error" in input) return input;
  const active = formData.get("active") === "on";

  const supabase = await createClient();
  const { error } = await supabase
    .from("fleets")
    .update({ ...input, active })
    .eq("id", fleetId);
  if (error) {
    return {
      error: error.code === "23505" ? "A van with this number plate already exists." : "Could not save. Please try again.",
    };
  }
  revalidatePath("/admin", "layout");
  return { ok: "Saved." };
}
