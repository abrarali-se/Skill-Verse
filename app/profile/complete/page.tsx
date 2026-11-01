"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ArrowLeft,
  BookOpen,
  Check,
  Info,
  Loader2,
  Sparkles,
  User,
} from "lucide-react";

import { ThemeToggle } from "@/components/shared/theme-toggle";
import { LogoutButton } from "@/components/logout-button";
import { createClient } from "@/lib/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { SkillTagField } from "@/app/profile/_components/skill-tag-field";
import { AvatarUploader } from "@/app/profile/_components/avatar-uploader";
import "./profile.css";

export default function CompleteProfilePage() {
  const router = useRouter();
  const client = createClient();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState("");
  const [bio, setBio] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [sharingSkills, setSharingSkills] = useState<string[]>([]);
  const [learningSkills, setLearningSkills] = useState<string[]>([]);

  const [formError, setFormError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      const {
        data: { user },
      } = await client.auth.getUser();

      if (!user) {
        router.replace("/login");
        return;
      }

      const { data: profile } = await client
        .from("profiles")
        .select("display_name, username, bio, avatar_url")
        .eq("id", user.id)
        .maybeSingle();

      if (!active) return;

      setDisplayName(
        profile?.display_name ?? user.user_metadata?.display_name ?? ""
      );
      setUsername(profile?.username ?? user.user_metadata?.username ?? "");
      setBio(profile?.bio ?? "");
      setAvatarUrl(
        profile?.avatar_url ?? user.user_metadata?.avatar_url ?? ""
      );

      const metadataSharing = user.user_metadata?.sharing_skills;
      const metadataLearning = user.user_metadata?.learning_skills;

      setSharingSkills(
        Array.isArray(metadataSharing) ? metadataSharing : []
      );
      setLearningSkills(
        Array.isArray(metadataLearning) ? metadataLearning : []
      );
      setLoading(false);
    }

    void loadProfile();

    return () => {
      active = false;
    };
  }, [client, router]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");

    if (!sharingSkills.length || !learningSkills.length) {
      setFormError("Add at least one skill in both lists.");
      return;
    }

    if (uploading) {
      setFormError("Please wait for the profile photo upload to finish.");
      return;
    }

    setSaving(true);

    const {
      data: { user },
    } = await client.auth.getUser();

    if (!user) {
      router.replace("/login");
      return;
    }

    // Auth signup creates the profile row; clients may update their own row only.
    const { data: updatedProfile, error: profileError } = await client
      .from("profiles")
      .update(
      {
        display_name: displayName.trim(),
        username: username.trim(),
        bio: bio.trim() || null,
        avatar_url: avatarUrl || null,
      }
      )
      .eq("id", user.id)
      .select("id")
      .maybeSingle();

    if (profileError) {
      setSaving(false);
      console.error("Supabase Profile Update Error:", profileError);
      setFormError(
        profileError.code === "23505"
          ? "That username is already taken."
          : `Unable to save profile: ${profileError.message}`
      );
      return;
    }

    if (!updatedProfile) {
      setSaving(false);
      setFormError(
        "Your profile record was not found. Please sign out and sign in again, or contact support."
      );
      return;
    }

    // 2. Helper function to ensure skills exist in the `skills` table and get their IDs
    async function getOrCreateSkillIds(skillNames: string[]): Promise<string[]> {
      const skillIds: string[] = [];

      for (const name of skillNames) {
        const trimmedName = name.trim();
        if (!trimmedName) continue;

        // Check if skill already exists
        const { data: existingSkill } = await client
          .from("skills")
          .select("id")
          .ilike("name", trimmedName)
          .maybeSingle();

        if (existingSkill) {
          skillIds.push(existingSkill.id);
        } else {
          // Insert new custom skill if it doesn't exist
          const { data: newSkill, error: insertError } = await client
            .from("skills")
            .insert({ name: trimmedName })
            .select("id")
            .single();

          if (!insertError && newSkill) {
            skillIds.push(newSkill.id);
          }
        }
      }
      return skillIds;
    }

    // Get UUIDs for sharing ('teach') and learning ('learn') skills
    const teachSkillIds = await getOrCreateSkillIds(sharingSkills);
    const learnSkillIds = await getOrCreateSkillIds(learningSkills);

    // Prepare rows matching your user_skills schema constraints
    const skillRows = [
      ...teachSkillIds.map((id) => ({
        user_id: user.id,
        skill_id: id,
        type: "teach" as const, // matches your CHECK (type IN ('teach', 'learn'))
        experience_level: "intermediate",
      })),
      ...learnSkillIds.map((id) => ({
        user_id: user.id,
        skill_id: id,
        type: "learn" as const, // matches your CHECK (type IN ('teach', 'learn'))
        experience_level: "intermediate",
      })),
    ];

    // Clear old user skills to prevent duplicates, then insert fresh selection
    await client.from("user_skills").delete().eq("user_id", user.id);

    const { error: skillsError } = await client
      .from("user_skills")
      .insert(skillRows);

    if (skillsError) {
      setSaving(false);
      console.error("Supabase User Skills Insert Error:", skillsError);
      setFormError(`Unable to save skills: ${skillsError.message}`);
      return;
    }

    // 3. Update Auth Metadata
    const { error: metadataError } = await client.auth.updateUser({
      data: {
        profile_completed: true,
        display_name: displayName.trim(),
        username: username.trim(),
        sharing_skills: sharingSkills,
        learning_skills: learningSkills,
      },
    });

    if (metadataError) {
      setSaving(false);
      setFormError("Profile saved, but account details could not be updated.");
      return;
    }

    router.push("/skill-swap");
  }

  if (loading) {
    return (
      <main className="grid min-h-screen place-items-center bg-muted/30">
        <Loader2 className="animate-spin text-primary" size={28} />
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-muted/30 text-foreground profile-completion-page">
      <header className="flex h-18 items-center justify-between border-b bg-background px-5 sm:px-8">
        <Link
          href="/"
          aria-label="Go to Skill-Verse home"
          className="flex items-center gap-2.5"
        >
          <span className="grid size-9 place-items-center rounded-xl bg-primary text-primary-foreground">
            <BookOpen size={20} />
          </span>
          <span className="font-heading text-lg font-extrabold">
            Skill<span className="text-primary">Verse</span>
          </span>
        </Link>

        <div className="flex items-center gap-3">
          <Link href="/skill-swap" className="profile-back-link">
            <ArrowLeft size={15} />
            <span>Back to dashboard</span>
          </Link>
          <span className="hidden text-xs font-bold text-muted-foreground sm:block">
            Profile setup
          </span>
          <LogoutButton />
          <ThemeToggle />
        </div>
      </header>

      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-8 sm:px-8 sm:py-12 lg:grid-cols-[280px_1fr] lg:gap-12">
        <aside className="space-y-6 lg:sticky lg:top-8 lg:h-fit">
          <div>
            <Badge className="gap-2 px-3 py-1.5">
              <Sparkles size={14} />
              One last step
            </Badge>

            <h1 className="mt-5 font-heading text-3xl font-extrabold leading-tight sm:text-4xl">
              Make Skill-Verse yours.
            </h1>

            <p className="mt-4 text-sm leading-6 text-muted-foreground">
              Create your public learning profile and find better skill
              exchange partners.
            </p>
          </div>

          <div className="rounded-2xl border bg-card p-5 shadow-sm">
            <div className="flex justify-between text-xs font-bold">
              <span>Profile setup</span>
              <span className="text-primary">Final step</span>
            </div>

            <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted">
              <div className="h-full w-3/4 rounded-full bg-primary" />
            </div>

            <div className="mt-5 space-y-4 text-xs">
              <div className="flex items-center gap-3 text-muted-foreground">
                <span className="grid size-6 place-items-center rounded-full bg-primary/10 text-primary">
                  <Check size={14} />
                </span>
                Account details
              </div>

              <div className="flex items-center gap-3 font-bold">
                <span className="grid size-6 place-items-center rounded-full bg-primary text-primary-foreground">
                  2
                </span>
                Your learning profile
              </div>

              <div className="flex items-center gap-3 text-muted-foreground">
                <span className="grid size-6 place-items-center rounded-full bg-muted">
                  3
                </span>
                Discover your peers
              </div>
            </div>
          </div>

          <p className="hidden items-start gap-2 text-xs leading-5 text-muted-foreground lg:flex">
            <Info className="mt-0.5 shrink-0 text-primary" size={15} />
            Your skills help us show you more relevant learning partners.
          </p>
        </aside>

        <section className="rounded-3xl border bg-card p-5 shadow-sm sm:p-8">
          <div className="mb-8">
            <p className="text-xs font-extrabold uppercase tracking-widest text-primary">
              Your public profile
            </p>
            <h2 className="mt-2 font-heading text-2xl font-bold">
              Tell us a little about you
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Add details that help other learners recognize and connect with
              you.
            </p>
          </div>

          <form className="space-y-7" onSubmit={handleSubmit}>
            <AvatarUploader
              displayName={displayName}
              avatarUrl={avatarUrl}
              onAvatarChange={setAvatarUrl}
              onUploadingChange={setUploading}
            />

            <div className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="displayName">Display name *</Label>
                <div className="relative">
                  <User
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                    size={16}
                  />
                  <Input
                    id="displayName"
                    className="pl-9"
                    value={displayName}
                    maxLength={60}
                    required
                    onChange={(event) => setDisplayName(event.target.value)}
                    placeholder="Your name"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="username">Username *</Label>
                <div className="relative">
                  <User
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                    size={16}
                  />
                  <Input
                    id="username"
                    className="pl-9"
                    value={username}
                    minLength={3}
                    maxLength={30}
                    required
                    pattern="[A-Za-z0-9._]{3,30}"
                    onChange={(event) => setUsername(event.target.value)}
                    placeholder="choose_a_username"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="profile-bio">Bio</Label>
              <Textarea
                id="profile-bio"
                value={bio}
                maxLength={500}
                className="min-h-28 resize-y"
                onChange={(event) => setBio(event.target.value)}
                placeholder="Tell the community about yourself."
              />
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Keep it short and friendly.</span>
                <span>{bio.length}/500</span>
              </div>
            </div>

            <div className="grid gap-5 rounded-2xl border bg-primary/3 p-4 sm:grid-cols-2">
              <SkillTagField
                label="I can share"
                skills={sharingSkills}
                onSkillsChange={setSharingSkills}
                placeholder="e.g. React"
              />
              <SkillTagField
                label="I want to learn"
                skills={learningSkills}
                onSkillsChange={setLearningSkills}
                placeholder="e.g. Python"
              />
            </div>

            {formError && (
              <p className="text-sm font-medium text-destructive" role="alert">
                {formError}
              </p>
            )}

            <div className="flex justify-end border-t pt-6">
              <Button
                type="submit"
                disabled={saving || uploading}
                className="gap-2"
              >
                {saving && <Loader2 className="animate-spin" size={17} />}
                {saving ? "Saving profile…" : "Continue to peer learning"}
                {!saving && <ArrowRight size={17} />}
              </Button>
            </div>
          </form>
        </section>
      </div>
    </main>
  );
}