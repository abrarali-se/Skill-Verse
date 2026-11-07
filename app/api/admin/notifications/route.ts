import { NextResponse } from "next/server";
import * as z from "zod";

import { requireAdmin } from "@/lib/admin-auth";
import { createAdminClient } from "@/lib/supabase/admin";

const patchSchema = z.object({
  notificationId: z.uuid().optional(),
  all: z.boolean().optional(),
}).refine((value) => Boolean(value.notificationId) !== Boolean(value.all), {
  message: "Choose one notification or all notifications.",
});

export async function GET() {
  const auth = await requireAdmin("viewer");
  if (auth instanceof NextResponse) return auth;

  const service = createAdminClient();
  const [{ data: notifications, error }, { data: reads, error: readsError }] = await Promise.all([
    service.from("admin_notifications").select("id, kind, title, detail, href, created_at").order("created_at", { ascending: false }).limit(200),
    service.from("admin_notification_reads").select("notification_id").eq("administrator_id", auth.user.id),
  ]);

  if (error || readsError) {
    console.error("Failed to load admin notifications.", error ?? readsError);
    return NextResponse.json({ error: "Unable to load notifications." }, { status: 500 });
  }

  const readIds = new Set((reads ?? []).map((read) => read.notification_id));
  return NextResponse.json((notifications ?? []).map((notification) => ({
    id: notification.id,
    kind: notification.kind,
    title: notification.title,
    detail: notification.detail,
    href: notification.href,
    createdAt: notification.created_at,
    read: readIds.has(notification.id),
  })), {
    headers: { "Cache-Control": "no-store" },
  });
}

export async function PATCH(request: Request) {
  const auth = await requireAdmin("viewer");
  if (auth instanceof NextResponse) return auth;

  const body = patchSchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: body.error.issues[0]?.message ?? "Choose notifications to mark as read." }, { status: 400 });

  const service = createAdminClient();
  let notificationIds: string[];
  if (body.data.all) {
    const { data, error } = await service.from("admin_notifications").select("id").limit(200);
    if (error) {
      console.error("Failed to load notifications to mark as read.", error);
      return NextResponse.json({ error: "Unable to update notification state." }, { status: 500 });
    }
    notificationIds = (data ?? []).map((row) => row.id);
  } else {
    notificationIds = [body.data.notificationId!];
  }

  if (!notificationIds.length) return NextResponse.json({ success: true });

  const { error } = await service.from("admin_notification_reads").upsert(
    notificationIds.map((notificationId) => ({
      notification_id: notificationId,
      administrator_id: auth.user.id,
    })),
    { onConflict: "notification_id,administrator_id" },
  );

  if (error) {
    console.error("Failed to mark admin notifications as read.", error);
    return NextResponse.json({ error: "Unable to update notification state." }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
