/** Shapes the admin API routes send to the admin screens. */

import type { SwapStatus } from "@/modules/peer-to-peer/lib/swaps";

export interface AdminListing {
  id: string;
  skillName: string;
  category: string;
  type: "teach" | "learn";
  level: string;
  visibility: "public" | "hidden";
  moderationStatus: "active" | "removed";
  moderationReason: string | null;
  archivedAt: string | null;
  createdAt: string;
  /** What the member wants back (offers) or can teach back (requests). */
  exchange: string[];
  openToAny: boolean;
  owner: { id: string; name: string; username: string };
}

export interface AdminSwap {
  id: string;
  status: SwapStatus;
  sender: { id: string; name: string };
  receiver: { id: string; name: string };
  senderTeaches: string;
  receiverTeaches: string;
  message: string;
  createdAt: string;
  respondedAt: string | null;
  cancelReason: string | null;
  cancelledBy: string | null;
}
