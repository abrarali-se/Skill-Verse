import type { MessageRow } from "@/shared/chat/chat";
import type { createAdminClient } from "@/lib/supabase/admin";

type Service = ReturnType<typeof createAdminClient>;

/**
 * Each conversation's newest message, in one query.
 * Falls back to one query per conversation if the database function isn't there yet
 * (supabase/migrations/20261122120000_chat_list_speed.sql).
 */
export async function lastMessages(service: Service, conversationIds: string[], columns: string) {
  const byConversation = new Map<string, MessageRow>();
  if (conversationIds.length === 0) return byConversation;

  const { data, error } = await service.rpc("chat_last_messages", { conversation_ids: conversationIds }).select(columns);
  if (!error) {
    for (const row of (data ?? []) as unknown as MessageRow[]) byConversation.set(row.conversation_id, row);
    return byConversation;
  }

  const rows = await Promise.all(
    conversationIds.map((id) => service.from("chat_messages").select(columns).eq("conversation_id", id).order("created_at", { ascending: false }).limit(1).maybeSingle()),
  );
  for (const { data: row } of rows) if (row) byConversation.set((row as unknown as MessageRow).conversation_id, row as unknown as MessageRow);
  return byConversation;
}

/** How many messages each conversation has, in one query (with the same fallback). */
export async function messageCounts(service: Service, conversationIds: string[]) {
  const counts = new Map<string, number>();
  if (conversationIds.length === 0) return counts;

  const { data, error } = await service.rpc("chat_message_counts", { conversation_ids: conversationIds });
  if (!error) {
    for (const row of (data ?? []) as { conversation_id: string; message_count: number }[]) counts.set(row.conversation_id, Number(row.message_count));
    return counts;
  }

  const rows = await Promise.all(conversationIds.map((id) => service.from("chat_messages").select("id", { count: "exact", head: true }).eq("conversation_id", id)));
  conversationIds.forEach((id, index) => counts.set(id, rows[index].count ?? 0));
  return counts;
}
