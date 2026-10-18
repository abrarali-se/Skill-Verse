import { NextResponse, type NextRequest } from "next/server";
import type { User } from "@supabase/supabase-js";

import { createAdminClient } from "@/lib/supabase/admin";

export async function GET(request: NextRequest) {
  const email = request.nextUrl.searchParams.get("email")?.trim().toLowerCase();

  if (!email) {
    return NextResponse.json(
      { error: "Email address is required" },
      { status: 400 },
    );
  }

  try {
    const supabase = createAdminClient();
    let user: User | undefined;
    for (let page = 1; !user; page += 1) {
      const { data, error } = await supabase.auth.admin.listUsers({
        page,
        perPage: 1000,
      });

      if (error) {
        console.error("Unable to check account status", error);
        return NextResponse.json(
          { error: "Unable to check account status" },
          { status: 500 },
        );
      }

      user = data.users.find(
        (candidate) => candidate.email?.toLowerCase() === email,
      );

      if (data.users.length < 1000) {
        break;
      }
    }

    if (!user) {
      return NextResponse.json({ exists: false });
    }

    const providers = user.identities?.map((identity) => identity.provider) ?? [];

    return NextResponse.json({
      exists: true,
      confirmed: Boolean(user.email_confirmed_at),
      providers,
    });
  } catch (error) {
    console.error("Account status service is unavailable", error);
    return NextResponse.json(
      { error: "Account status service is unavailable" },
      { status: 503 },
    );
  }
}
