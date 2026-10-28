import { NextResponse, type NextRequest } from "next/server";
import type { User } from "@supabase/supabase-js";

import { allowAuthRequest } from "@/lib/auth-rate-limit";
import { createAdminClient } from "@/lib/supabase/admin";

type AccountStatus =
  | "available"
  | "email_exists"
  | "google_exists"
  | "unverified_exists"
  | "admin_exists";

function response(
  status: AccountStatus,
  message: string,
  canReset = false,
) {
  return NextResponse.json(
    { status, message, canReset },
    { headers: { "Cache-Control": "no-store" } },
  );
}

async function findUserByEmail(email: string): Promise<User | null> {
  const supabase = createAdminClient();

  for (let page = 1; page <= 10; page += 1) {
    const { data, error } = await supabase.auth.admin.listUsers({
      page,
      perPage: 1000,
    });

    if (error) throw error;

    const user = data.users.find(
      (candidate) => candidate.email?.toLowerCase() === email,
    );

    if (user || data.users.length < 1000) return user ?? null;
  }

  return null;
}

export async function GET(request: NextRequest) {
  const email = request.nextUrl.searchParams.get("email")?.trim().toLowerCase();
  const purpose = request.nextUrl.searchParams.get("purpose") ?? "signup";
  const address = request.headers.get("x-forwarded-for")?.split(",")[0] ?? "unknown";

  if (!allowAuthRequest(`account-check:${address}`)) {
    return NextResponse.json(
      { status: "rate_limited", message: "Please wait before trying again." },
      { status: 429, headers: { "Retry-After": "60" } },
    );
  }

  if (!email || !email.includes("@")) {
    return NextResponse.json(
      { status: "invalid", message: "Enter a valid email address." },
      { status: 400 },
    );
  }

  try {
    const user = await findUserByEmail(email);

    if (!user) {
      return response(
        "available",
        purpose === "password-reset"
          ? "No account was found for this email."
          : "Email is available.",
      );
    }

    const providers = user.identities?.map((identity) => identity.provider) ?? [];
    const supabase = createAdminClient();
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();

    if (profile?.role === "admin") {
      return response(
        "admin_exists",
        "This account already exists. Please sign in.",
        purpose === "password-reset",
      );
    }

    if (!user.email_confirmed_at) {
      return response(
        "unverified_exists",
        "This email already has an account. Verify it or sign in.",
      );
    }

    if (providers.length === 1 && providers[0] === "google") {
      return response(
        "google_exists",
        "This email uses Google sign-in. Continue with Google.",
      );
    }

    return response(
      "email_exists",
      "Email already exists. Sign in instead.",
      purpose === "password-reset",
    );
  } catch (error) {
    console.error("Unable to check account availability.", error);
    return NextResponse.json(
      { status: "unavailable", message: "Unable to check this email right now." },
      { status: 503 },
    );
  }
}
