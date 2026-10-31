import { NextResponse, type NextRequest } from "next/server";

import { allowAuthRequest } from "@/lib/auth-rate-limit";
import { createAdminClient } from "@/lib/supabase/admin";

type AccountStatus =
  | "available"
  | "email_exists"
  | "google_exists"
  | "unverified_exists"
  | "admin_exists"
  | "account_unavailable";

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
    const supabase = createAdminClient();
    const { data: account, error } = await supabase
      .from("user_auth_management")
      .select("role, account_status, email_verified, providers")
      .eq("email", email)
      .maybeSingle();

    if (error) {
      console.error("Unable to read auth management record.", error);
      return NextResponse.json(
        { status: "unavailable", message: "Unable to check this email right now." },
        { status: 503 },
      );
    }

    if (!account) {
      return response(
        "available",
        purpose === "password-reset"
          ? "No account was found for this email."
          : "Email is available.",
      );
    }

    const providers = account.providers ?? [];

    if (account.account_status !== "active") {
      return response(
        "account_unavailable",
        "This account is unavailable. Please contact support.",
      );
    }

    if (account.role === "admin") {
      return response(
        "admin_exists",
        "This account already exists. Please sign in.",
        purpose === "password-reset" && providers.includes("email"),
      );
    }

    if (!account.email_verified) {
      return response(
        "unverified_exists",
        "This email already has an account. Verify it or sign in.",
      );
    }

    if (!providers.includes("email") && providers.includes("google")) {
      return response(
        "google_exists",
        "This email uses Google sign-in. Continue with Google.",
      );
    }

    return response(
      "email_exists",
      "Email already exists. Sign in instead.",
      purpose === "password-reset" && providers.includes("email"),
    );
  } catch (error) {
    console.error("Unable to check account availability.", error);
    return NextResponse.json(
      { status: "unavailable", message: "Unable to check this email right now." },
      { status: 503 },
    );
  }
}
