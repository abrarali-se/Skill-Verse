import { NextResponse } from "next/server";

import { findMatches } from "@/lib/swap-server";
import { requireUser } from "@/lib/user-auth";

export async function GET() {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  try {
    return NextResponse.json(await findMatches(user.id), { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Failed to load matches.", error);
    return NextResponse.json({ error: "Unable to load your matches." }, { status: 500 });
  }
}
