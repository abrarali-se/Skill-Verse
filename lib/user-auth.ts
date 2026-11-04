import type { User } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

import { initialsFor } from "@/lib/initials";
import { createClient } from "@/lib/server";
import { createAdminClient } from "@/lib/supabase/admin";

export interface AppUser {
  id: string;
  name: string;
  email: string;
  initials: string;
  avatarUrl: string | null;
  username: string;
  headline: string;
  location: string;
  bio: string;
  emailVerified: boolean;
  hasPassword: boolean;
  joinedAt: string;
  isAdmin: boolean;
}

async function currentUser(): Promise<User | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();

  return error ? null : data.user;
}

/** Returns the signed-in user, or the error response to send back. */
export async function requireUser(): Promise<User | NextResponse> {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });

  const { data: profile } = await createAdminClient().from("profiles").select("is_banned").eq("id", user.id).maybeSingle();
  if (profile?.is_banned) return NextResponse.json({ error: "This account is suspended." }, { status: 403 });

  return user;
}

/** The signed-in user's details for the app shell, or null when signed out. */
export async function getAppUser(): Promise<AppUser | null> {
  const user = await currentUser();
  if (!user) return null;

  const { data: profile } = await createAdminClient()
    .from("profiles")
    .select("display_name, full_name, username, avatar_url, headline, location, bio, role")
    .eq("id", user.id)
    .maybeSingle();

  const metadata = user.user_metadata ?? {};
  const name = profile?.display_name || profile?.full_name || metadata.full_name || metadata.name || user.email?.split("@")[0] || "Learner";

  return {
    id: user.id,
    name,
    email: user.email ?? "",
    initials: initialsFor(name),
    avatarUrl: profile?.avatar_url ?? metadata.avatar_url ?? null,
    username: profile?.username ?? "",
    headline: profile?.headline ?? "",
    location: profile?.location ?? "",
    bio: profile?.bio ?? "",
    emailVerified: Boolean(user.email_confirmed_at),
    hasPassword: (user.identities ?? []).some((identity) => identity.provider === "email"),
    joinedAt: user.created_at,
    isAdmin: profile?.role === "admin",
  };
}
