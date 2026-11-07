/** Shapes and labels for the swap flow, shared by the API routes and the UI. */

import type { PostLanguage, SessionFormat, SkillAvailability, SkillLevel, SkillName, SkillType } from "@/lib/skills";

export interface PersonSummary {
  id: string;
  name: string;
  initials: string;
  avatarUrl: string | null;
  headline: string;
  location: string;
  trust: number;
  rating: number;
  sessions: number;
  online: boolean;
}

export interface SkillRef {
  skillId: string;
  name: string;
  category: string;
  level: SkillLevel;
  availability: SkillAvailability[];
}

/** Where two people stand with each other right now. */
export type PairStatus = "none" | "sent" | "received" | "active";

export type MatchTier = "full" | "partial";

export interface SwapMatch {
  person: PersonSummary;
  tier: MatchTier;
  /** Skills you teach that they want to learn. */
  youTeach: SkillRef[];
  /** Skills they teach that you want to learn. */
  youLearn: SkillRef[];
  score: number;
  pairStatus: PairStatus;
  /** True when the match depends on an "open to anything" offer. */
  viaOpen: boolean;
}

/** One live post, as other members see it. */
export interface PostSummary {
  listingId: string;
  type: SkillType;
  skill: SkillRef;
  exchange: SkillName[];
  openToAny: boolean;
  languages: PostLanguage[];
  sessionMinutes: number;
}

export interface ExploreItem extends PostSummary {
  description: string;
  years: number | null;
  format: SessionFormat;
  createdAt: string;
  person: PersonSummary;
}

export interface ProfilePost extends PostSummary {
  description: string;
  years: number | null;
  format: SessionFormat;
  createdAt: string;
}

export interface ProfileReview {
  stars: number;
  body: string | null;
  createdAt: string;
  reviewer: { name: string; initials: string; avatarUrl: string | null };
}

export interface PersonProfile {
  person: PersonSummary;
  bio: string;
  username: string;
  joinedAt: string | null;
  stats: { completedSessions: number; avgRating: number; reviewCount: number; activeSwaps: number };
  reviews: ProfileReview[];
  /** When they're usually free, across their posts. */
  availability: string[];
  languages: PostLanguage[];
  /** Set when you two have an accepted swap, so you can jump to the chat. */
  conversationId: string | null;
  posts: ProfilePost[];
  /** Everything they can teach or want, including what their posts offer in exchange. */
  teaches: SkillRef[];
  learns: SkillRef[];
  openToAny: boolean;
  pairStatus: PairStatus;
  blocked: boolean;
}

export type SwapStatus = "pending" | "accepted" | "rejected" | "ignored" | "cancelled";

export interface SwapItem {
  id: string;
  direction: "sent" | "received";
  /** What this person sees. A sender never learns that a request was ignored. */
  status: SwapStatus;
  person: PersonSummary;
  youTeach: string;
  youLearn: string;
  message: string;
  createdAt: string;
  respondedAt: string | null;
  cancelReason: string | null;
  cancelledByYou: boolean;
  /** Set once the swap is accepted. */
  conversationId: string | null;
}

export interface SwapBoard {
  received: SwapItem[];
  sent: SwapItem[];
  active: SwapItem[];
  history: SwapItem[];
}

export const ONLINE_WINDOW_MS = 5 * 60 * 1000;
export const MAX_OPEN_SENT_REQUESTS = 10;
export const MAX_INTRO_LENGTH = 500;

export function relevanceLabel(score: number) {
  if (score >= 60) return { label: "High relevance", tone: "success" as const };
  if (score >= 45) return { label: "Medium relevance", tone: "info" as const };
  return { label: "Low relevance", tone: "neutral" as const };
}

export const SWAP_STATUS_LABELS: Record<SwapStatus, string> = {
  pending: "Waiting for reply",
  accepted: "Active swap",
  rejected: "Declined",
  ignored: "Ignored",
  cancelled: "Cancelled",
};
