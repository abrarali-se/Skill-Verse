import * as z from "zod";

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

export type ProfileInput = z.infer<typeof profileSchema>;
export type PreferencesInput = z.infer<typeof preferencesSchema>;
