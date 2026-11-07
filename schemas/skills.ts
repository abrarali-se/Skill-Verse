import * as z from "zod";

import { MAX_DESCRIPTION_LENGTH, MAX_EXCHANGE_SKILLS } from "@/lib/skills";

const detailsShape = {
  level: z.enum(["beginner", "intermediate", "advanced", "expert"]),
  years: z.number().int().min(0).max(50).nullable(),
  description: z.string().trim().max(MAX_DESCRIPTION_LENGTH),
  availability: z.array(z.enum(["weekdays", "weeknights", "weekends", "flexible"])).max(4),
  format: z.enum(["video", "chat", "either"]),
  visibility: z.enum(["public", "hidden"]),
  exchangeSkillIds: z.array(z.uuid()).max(MAX_EXCHANGE_SKILLS),
  openToAny: z.boolean(),
  languages: z.array(z.enum(["english", "urdu"])).min(1, "Choose at least one language.").max(2),
  sessionMinutes: z.union([z.literal(30), z.literal(45), z.literal(60), z.literal(90), z.literal(120)]),
};

/** A listing picks a skill from the catalog, or names a new one with a category. */
export const createSkillSchema = z
  .object({
    ...detailsShape,
    type: z.enum(["teach", "learn"]),
    skillId: z.uuid().optional(),
    customName: z
      .string()
      .trim()
      .regex(/^[\p{L}\p{N}][\p{L}\p{N} .+#/&'-]{1,49}$/u, "Use 2 to 50 letters, numbers and common symbols.")
      .optional(),
    categoryId: z.uuid().optional(),
  })
  .refine((value) => Boolean(value.skillId) !== Boolean(value.customName && value.categoryId), {
    message: "Choose a skill from the list, or name a new one with a category.",
  });

export const updateSkillSchema = z.object(detailsShape).partial();

export const profileSchema = z.object({
  name: z.string().trim().min(2, "Enter your name.").max(60),
  username: z.string().trim().regex(/^[A-Za-z0-9._]{3,30}$/, "Use 3 to 30 letters, numbers, dots or underscores."),
  headline: z.string().trim().max(100),
  location: z.string().trim().max(80),
  bio: z.string().trim().max(500),
});

export const preferencesSchema = z.object({
  profileVisibility: z.enum(["public", "private"]),
  showOnlineStatus: z.boolean(),
  emailNotifications: z.boolean(),
  inappNotifications: z.boolean(),
  timezone: z.string().trim().max(60).refine((zone) => {
    try {
      new Intl.DateTimeFormat("en", { timeZone: zone });
      return true;
    } catch {
      return false;
    }
  }, "Choose a valid time zone."),
});

export type CreateSkillInput = z.infer<typeof createSkillSchema>;
export type ProfileInput = z.infer<typeof profileSchema>;
export type PreferencesInput = z.infer<typeof preferencesSchema>;
