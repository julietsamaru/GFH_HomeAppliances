
import { supabase } from "./supabase";

export type Role = "Admin" | "Manager" | "Staff" | "Customer";

export interface Profile {
  id: string;
  email: string;
  fullName: string;
  role: Role;
  phone: string;
  address: string;
  isActive: boolean;
  mustChangePassword: boolean;
}

export function isValidRole(role: unknown): role is Role {
  return (
    role === "Admin" ||
    role === "Manager" ||
    role === "Staff" ||
    role === "Customer"
  );
}

export const isAdminRole = (role: unknown): role is "Admin" =>
  role === "Admin";

export const isManagerRole = (role: unknown): role is "Manager" =>
  role === "Manager";

export const isStaffRole = (
  role: unknown,
): role is "Admin" | "Manager" | "Staff" =>
  role === "Admin" || role === "Manager" || role === "Staff";

function toProfile(row: Record<string, unknown>): Profile | null {
  if (!isValidRole(row.role) || !row.id) {
    return null;
  }

  return {
    id: String(row.id),
    email: String(row.email ?? ""),
    fullName: String(row.full_name ?? ""),
    role: row.role,
    phone: String(row.phone ?? ""),
    address: String(row.address ?? ""),
    isActive: row.is_active === true,
    mustChangePassword: row.must_change_password === true,
  };
}

export async function loadProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .maybeSingle();

  if (error || !data) return null;

  return toProfile(data as Record<string, unknown>);
}

export async function getSessionProfile(): Promise<Profile | null> {
  const { data } = await supabase.auth.getSession();
  const user = data.session?.user;

  if (!user) return null;

  return loadProfile(user.id);
}

export async function signInWithPassword(
  email: string,
  password: string,
): Promise<{ profile: Profile | null; error: string }> {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });

  if (error || !data.user) {
    return { profile: null, error: "Incorrect email or password" };
  }

  const profile = await loadProfile(data.user.id);

  if (!profile) {
    await supabase.auth.signOut();

    return {
      profile: null,
      error:
        "Your account has an invalid or missing profile. Please contact the administrator.",
    };
  }

  if (!profile.isActive) {
    await supabase.auth.signOut();

    return {
      profile: null,
      error: "Your account is inactive. Please contact the administrator.",
    };
  }

  return { profile, error: "" };
}

export async function completePasswordChange(
  newPassword: string,
): Promise<string> {
  const { data: sessionData, error: sessionError } =
    await supabase.auth.getSession();

  if (sessionError || !sessionData.session) {
    return "Your session has expired. Please sign in again.";
  }

  const { data, error } = await supabase.functions.invoke(
    "admin-manage-staff",
    {
      body: {
        action: "complete_password_change",
        newPassword,
      },
    },
  );

  if (error) {
    return "Unable to update your password. Please try again.";
  }

  if (!data?.success) {
    return data?.error || "Password change could not be completed.";
  }

  const profile = await loadProfile(sessionData.session.user.id);

  if (!profile || !profile.isActive || profile.mustChangePassword) {
    return "Your password was updated, but account verification is incomplete. Please contact the administrator.";
  }

  return "";
}

export async function signUpCustomer(input: {
  name: string;
  email: string;
  phone: string;
  address: string;
  password: string;
}): Promise<{ profile: Profile | null; error: string }> {
  const { data, error } = await supabase.auth.signUp({
    email: input.email.trim(),
    password: input.password,
    options: {
      data: {
        full_name: input.name,
        phone: input.phone,
        address: input.address,
      },
    },
  });

  if (error) return { profile: null, error: error.message };

  if (!data.session || !data.user) {
    return {
      profile: null,
      error: "Account created. Please confirm your email, then sign in.",
    };
  }

  const profile = await loadProfile(data.user.id);

  if (!profile || profile.role !== "Customer") {
    await supabase.auth.signOut();

    return {
      profile: null,
      error: "The customer account profile could not be verified.",
    };
  }

  return { profile, error: "" };
}

export async function updateMyProfile(fields: {
  name: string;
  phone: string;
  address: string;
}): Promise<string> {
  const { data } = await supabase.auth.getUser();

  if (!data.user) {
    return "You are signed out. Please sign in again.";
  }

  const { error } = await supabase
    .from("profiles")
    .update({
      full_name: fields.name,
      phone: fields.phone,
      address: fields.address,
    })
    .eq("id", data.user.id);

  return error ? error.message : "";
}

export async function signOut(): Promise<void> {
  await supabase.auth.signOut();
}
