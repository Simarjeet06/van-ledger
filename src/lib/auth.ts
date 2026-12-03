import { redirect } from "next/navigation";
import { cache } from "react";
import type { Role, Shift } from "./constants";
import { createClient } from "./supabase/server";

export type Profile = {
  id: string;
  username: string;
  full_name: string;
  phone: string;
  role: Role;
  shift: Shift | null;
  // the van a driver works on; null for admins
  fleet_id: string | null;
  monthly_salary: number | null;
  active: boolean;
};

// The logged-in user's profile, or null. Cached per request.
export const getProfile = cache(async (): Promise<Profile | null> => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data } = await supabase.from("profiles").select("*").eq("id", user.id).single();
  if (!data || !data.active) return null;
  return data as Profile;
});

export function homeFor(role: Role): string {
  return role === "admin" ? "/admin" : "/driver";
}

// Use at the top of every protected page and server action.
export async function requireRole(role: Role): Promise<Profile> {
  const profile = await getProfile();
  if (!profile) redirect("/login");
  if (profile.role !== role) redirect(homeFor(profile.role));
  return profile;
}
