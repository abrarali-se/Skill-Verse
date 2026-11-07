import { NextResponse } from "next/server";
import * as z from "zod";

import { createAdminClient } from "@/lib/supabase/admin";
import { requireUser } from "@/lib/user-auth";

/** Deletes one of your own messages. Both people see that it was deleted. */
export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const parsed = z.uuid().safeParse((await context.params).id);
  if (!parsed.success) return NextResponse.json({ error: "This message wasn't found." }, { status: 404 });

  const { data, error } = await createAdminClient()
    .from("chat_messages")
    .update({ deleted_at: new Date().toISOString(), content: "", media_url: null })
    .eq("id", parsed.data)
    .eq("sender_id", user.id)
    .is("deleted_at", null)
    .select("id")
    .maybeSingle();

  if (error) {
    console.error("Failed to delete message.", error);
    return NextResponse.json({ error: "Unable to delete this message." }, { status: 500 });
  }

  return data ? NextResponse.json({ success: true }) : NextResponse.json({ error: "This message wasn't found." }, { status: 404 });
}
