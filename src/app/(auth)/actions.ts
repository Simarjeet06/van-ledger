"use server";

import { redirect } from "next/navigation";
import { homeFor, type Profile } from "@/lib/auth";
import { MIN_PASSWORD_LENGTH } from "@/lib/constants";
import { normalizePhone, phoneToAuthEmail } from "@/lib/phone";
import { createAdminClient, createClient } from "@/lib/supabase/server";

export type FormState = { error?: string } | undefined;

export async function login(_: FormState, formData: FormData): Promise<FormState> {
  const phone = normalizePhone(String(formData.get("phone") ?? ""));
  const password = String(formData.get("password") ?? "");
  if (!phone) return { error: "Enter a valid 10-digit mobile number." };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: phoneToAuthEmail(phone),
    password,
  });
  if (error || !data.user) return { error: "Wrong phone number or password." };

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, active")
    .eq("id", data.user.id)
    .single<Pick<Profile, "role" | "active">>();

  if (!profile || !profile.active) {
    await supabase.auth.signOut();
    return { error: "This account is disabled. Please contact the admin." };
  }
  redirect(homeFor(profile.role));
}

// First-time sign up. Only numbers on the admin allowlist can sign up here;
// drivers are created by an admin from the Drivers page.
export async function signup(_: FormState, formData: FormData): Promise<FormState> {
  const phone = normalizePhone(String(formData.get("phone") ?? ""));
  const fullName = String(formData.get("full_name") ?? "").trim();
  const username = String(formData.get("username") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

  if (!phone) return { error: "Enter a valid 10-digit mobile number." };
  if (!fullName) return { error: "Enter your name." };
  if (!/^[a-z0-9_]{3,30}$/.test(username))
    return { error: "Username must be 3–30 characters: letters, numbers or _." };
  if (password.length < MIN_PASSWORD_LENGTH)
    return { error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters.` };
  if (password !== confirm) return { error: "Passwords do not match." };

  const admin = createAdminClient();

  const { data: allowed } = await admin
    .from("admin_allowlist")
    .select("phone")
    .eq("phone", phone)
    .maybeSingle();
  if (!allowed) {
    return {
      error: "This number can't sign up. Drivers: ask the admin to create your account.",
    };
  }

  const { data: existing } = await admin
    .from("profiles")
    .select("id")
    .or(`phone.eq.${phone},username.eq.${username}`);
  if (existing && existing.length > 0) {
    return { error: "This phone number or username is already registered. Please log in." };
  }

  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email: phoneToAuthEmail(phone),
    password,
    email_confirm: true,
  });
  if (createError || !created.user) {
    return { error: "Could not create the account. Please try again." };
  }

  const { error: profileError } = await admin.from("profiles").insert({
    id: created.user.id,
    username,
    full_name: fullName,
    phone,
    role: "admin",
  });
  if (profileError) {
    await admin.auth.admin.deleteUser(created.user.id);
    return { error: "Could not save your profile. Please try again." };
  }

  const supabase = await createClient();
  await supabase.auth.signInWithPassword({ email: phoneToAuthEmail(phone), password });
  redirect("/admin");
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
