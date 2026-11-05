/** Skill listing rules and labels, shared by the API routes and the UI. */

export const SKILL_TYPES = [
  { value: "teach", label: "Can teach" },
  { value: "learn", label: "Want to learn" },
] as const;

export const SKILL_LEVELS = [
  { value: "beginner", label: "Beginner" },
  { value: "intermediate", label: "Intermediate" },
  { value: "advanced", label: "Advanced" },
  { value: "expert", label: "Expert" },
] as const;

export const SKILL_AVAILABILITY = [
  { value: "weekdays", label: "Weekdays" },
  { value: "weeknights", label: "Weeknights" },
  { value: "weekends", label: "Weekends" },
  { value: "flexible", label: "Flexible" },
] as const;

export const SESSION_FORMATS = [
  { value: "video", label: "Video call" },
  { value: "chat", label: "Chat" },
  { value: "either", label: "Either" },
] as const;

export type SkillType = (typeof SKILL_TYPES)[number]["value"];
export type SkillLevel = (typeof SKILL_LEVELS)[number]["value"];
export type SkillAvailability = (typeof SKILL_AVAILABILITY)[number]["value"];
export type SessionFormat = (typeof SESSION_FORMATS)[number]["value"];
export type SkillVisibility = "public" | "hidden";

export const MAX_LISTINGS_PER_USER = 30;
export const MAX_DESCRIPTION_LENGTH = 600;
const GOOD_DESCRIPTION_LENGTH = 60;

export interface SkillDetails {
  level: SkillLevel;
  years: number | null;
  description: string;
  availability: SkillAvailability[];
  format: SessionFormat;
  visibility: SkillVisibility;
}

export interface SkillListing extends SkillDetails {
  id: string;
  type: SkillType;
  skillId: string;
  skillName: string;
  category: string;
  createdAt: string;
  updatedAt: string;
  stats: {
    views: number;
    requests: number;
    sessions: number;
    /** Other people with a visible listing in the opposite direction. */
    demand: number;
  };
}

export interface SkillCatalog {
  categories: { id: string; name: string }[];
  skills: { id: string; name: string; category: string }[];
}

export function labelFor<T extends { value: string; label: string }>(options: readonly T[], value: string) {
  return options.find((option) => option.value === value)?.label ?? value;
}

/** Scores how ready a listing is for matching, and says what would improve it. */
export function listingStrength(type: SkillType, details: Pick<SkillDetails, "years" | "description" | "availability">) {
  const teaching = type === "teach";
  const checks = [
    {
      done: details.description.trim().length >= GOOD_DESCRIPTION_LENGTH,
      points: 40,
      tip: teaching ? "Describe what you can teach and how you'd teach it." : "Describe what you want to achieve with this skill.",
    },
    { done: details.availability.length > 0, points: 25, tip: "Choose when you're usually free." },
    ...(teaching ? [{ done: details.years !== null, points: 15, tip: "Add your years of experience." }] : []),
  ];
  const base = 100 - checks.reduce((sum, check) => sum + check.points, 0);

  return {
    score: base + checks.filter((check) => check.done).reduce((sum, check) => sum + check.points, 0),
    tips: checks.filter((check) => !check.done).map((check) => check.tip),
  };
}
