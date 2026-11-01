import type { User } from "@supabase/supabase-js";

import { createClient } from "@/lib/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function getAdminUser(): Promise<User | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: profile, error } = await createAdminClient()
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (error || profile?.role !== "admin") return null;

  if (process.env.ADMIN_REQUIRE_MFA === "true") {
    const { data: assurance, error: assuranceError } =
      await supabase.auth.mfa.getAuthenticatorAssuranceLevel();

    if (
      assuranceError ||
      assurance?.currentLevel !== "aal2"
    ) {
      return null;
    }
  }

  return user;
}
