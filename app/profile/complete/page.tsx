"use client";

import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  Check,
  ImagePlus,
  Info,
  Sparkles,
  X,
} from "lucide-react";
import { AuthButton } from "@/components/shared/auth-button";
import { TextField } from "@/components/shared/text-field";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { LogoutButton } from "@/components/logout-button";
import { createClient } from "@/lib/client";

function initialsFor(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("") || "SV";
}

function SkillTagField({
  label,
  skills,
  onSkillsChange,
  placeholder,
}: {
  label: string;
  skills: string[];
  onSkillsChange: (skills: string[]) => void;
  placeholder: string;
}) {
  const [value, setValue] = useState("");

  function addSkill() {
    const skill = value.trim();
    if (
      skill &&
      !skills.some((item) => item.toLocaleLowerCase() === skill.toLocaleLowerCase())
    ) {
      onSkillsChange([...skills, skill]);
    }
    setValue("");
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      addSkill();
    }
  }

  return (
    <div className="flex min-w-0 flex-col gap-2">
      <label className="text-xs font-bold text-auth-label">
        {label} <span className="text-auth-primary">*</span>
      </label>
      <div className="flex min-h-12 flex-wrap items-center gap-2 rounded-xl border border-auth-border bg-auth-surface px-2.5 py-2 focus-within:border-auth-focus focus-within:shadow-[0_0_0_3px_var(--auth-focus-ring)]">
        {skills.map((skill) => (
          <span
            className="inline-flex max-w-full items-center gap-1 rounded-lg bg-auth-primary-soft px-2.5 py-1.5 text-xs font-semibold text-auth-link"
            key={skill}
          >
            <span className="truncate">{skill}</span>
            <button
              aria-label={`Remove ${skill}`}
              className="grid size-4 shrink-0 place-items-center rounded-full text-auth-link/70 hover:bg-white/70 hover:text-auth-link focus-visible:outline-2 focus-visible:outline-auth-focus"
              onClick={() =>
                onSkillsChange(skills.filter((item) => item !== skill))
              }
              type="button"
            >
              <X aria-hidden="true" size={12} />
            </button>
          </span>
        ))}
        <input
          aria-label={`Add a skill for ${label}`}
          className="min-w-28 flex-1 border-0 bg-transparent px-1 py-1 text-sm text-auth-input-foreground outline-none placeholder:text-auth-placeholder"
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={skills.length ? "Add another…" : placeholder}
          value={value}
        />
        {value.trim() && (
          <button
            className="rounded-md px-2 py-1 text-xs font-bold text-auth-link hover:bg-auth-primary-soft"
            onClick={addSkill}
            type="button"
          >
            Add
          </button>
        )}
      </div>
      <span className="text-[11px] leading-5 text-auth-muted">
        Type a skill and press Enter or comma.
      </span>
    </div>
  );
}

export default function CompleteProfilePage() {
  const router = useRouter();
  const photoInput = useRef<HTMLInputElement>(null);
  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState("");
  const [bio, setBio] = useState("");
  const [sharingSkills, setSharingSkills] = useState<string[]>([]);
  const [learningSkills, setLearningSkills] = useState<string[]>([]);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState("");
  const [skillsError, setSkillsError] = useState("");

  useEffect(
    () => () => {
      if (photoPreview) URL.revokeObjectURL(photoPreview);
    },
    [photoPreview],
  );

  function handlePhotoChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!["image/png", "image/jpeg"].includes(file.type)) {
      setPhotoError("Choose a PNG or JPG image.");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setPhotoError("Choose an image smaller than 5 MB.");
      event.target.value = "";
      return;
    }

    setPhotoError("");
    setPhotoPreview(URL.createObjectURL(file));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!sharingSkills.length || !learningSkills.length) {
      setSkillsError("Add at least one skill in each list to continue.");
      return;
    }

    setSkillsError("");
    void createClient()
      .auth.updateUser({
        data: {
          profile_completed: true,
          display_name: displayName.trim(),
          username: username.trim(),
          bio: bio.trim(),
          sharing_skills: sharingSkills,
          learning_skills: learningSkills,
        },
      })
      .then(({ error }) => {
        if (error) {
          setSkillsError("Unable to save your profile. Please try again.");
          return;
        }
        router.push("/skill-swap");
      });
  }

  return (
    <main className="min-h-svh bg-[#f5f8f6] text-auth-foreground dark:bg-auth-background">
      <header className="flex h-[72px] items-center justify-between border-b border-auth-border-soft bg-white/90 px-5 sm:px-8 dark:bg-auth-background/90">
        <Link aria-label="Go to Skill-Verse home" className="flex items-center gap-2.5" href="/">
          <span className="grid size-9 place-items-center rounded-[11px] bg-auth-primary text-white">
            <BookOpen aria-hidden="true" size={20} />
          </span>
          <span className="font-heading text-lg font-extrabold tracking-tight text-auth-brand-foreground">
            Skill<span className="text-auth-brand-highlight">Verse</span>
          </span>
        </Link>
        <div className="flex items-center gap-3">
          <span className="text-[10px] font-bold uppercase tracking-[0.8px] text-auth-muted sm:text-xs">
            Profile setup
          </span>
          <LogoutButton/>
          <ThemeToggle />
        </div>
      </header>

      <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-8 sm:px-8 sm:py-12 lg:grid-cols-[minmax(230px,0.7fr)_minmax(0,1.3fr)] lg:gap-12 lg:py-16">
        <aside className="flex flex-col justify-between gap-7 lg:sticky lg:top-10 lg:h-fit">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-[#d4e8dc] bg-white px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.8px] text-auth-link">
              <Sparkles aria-hidden="true" size={14} />
              One last step
            </span>
            <h1 className="mt-5 max-w-md font-heading text-3xl font-extrabold leading-tight tracking-[-1.2px] sm:text-4xl">
              Make Skill-Verse yours.
            </h1>
            <p className="mt-3 max-w-md text-sm leading-6 text-auth-muted">
              Introduce yourself to the community and tell people what you can
              share and what you&apos;re excited to learn.
            </p>
          </div>

          <div className="rounded-2xl border border-[#dce9e1] bg-white p-5 shadow-[0_10px_30px_rgba(30,72,50,0.04)]">
            <div className="flex items-center justify-between text-xs font-bold text-auth-label">
              <span>Profile setup</span>
              <span className="text-auth-link">Final step</span>
            </div>
            <div
              aria-label="Profile setup progress"
              className="mt-3 h-2 overflow-hidden rounded-full bg-[#e8efeb]"
              role="img"
            >
              <div className="h-full w-3/4 rounded-full bg-auth-primary" />
            </div>
            <div className="mt-5 space-y-4">
              <div className="flex items-center gap-3 text-xs text-auth-muted">
                <span className="grid size-6 place-items-center rounded-full bg-auth-primary-soft text-auth-link">
                  <Check aria-hidden="true" size={14} />
                </span>
                Account details
              </div>
              <div className="flex items-center gap-3 text-xs font-bold text-auth-label">
                <span className="grid size-6 place-items-center rounded-full bg-auth-primary text-white">
                  2
                </span>
                Your learning profile
              </div>
              <div className="flex items-center gap-3 text-xs text-auth-muted">
                <span className="grid size-6 place-items-center rounded-full bg-[#f1f5f2] text-auth-muted">
                  3
                </span>
                Discover your peers
              </div>
            </div>
          </div>

          <p className="hidden items-start gap-2 text-xs leading-5 text-auth-muted lg:flex">
            <Info aria-hidden="true" className="mt-0.5 shrink-0 text-auth-link" size={15} />
            Your skills help us show you more relevant learning partners.
          </p>
        </aside>

        <section className="min-w-0 rounded-2xl border border-auth-border-soft bg-white p-5 shadow-[0_16px_50px_rgba(24,62,42,0.06)] sm:p-8 dark:bg-auth-surface dark:shadow-none">
          <div className="mb-7">
            <p className="text-[10px] font-extrabold uppercase tracking-[1px] text-auth-link">
              Your public profile
            </p>
            <h2 className="mt-1 font-heading text-xl font-bold tracking-tight sm:text-2xl">
              Tell us a little about you
            </h2>
            <p className="mt-2 text-xs leading-5 text-auth-muted">
              You can update these details later. Fields marked with * are
              required.
            </p>
          </div>

          <form className="flex flex-col gap-5" onSubmit={handleSubmit}>
            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#e2e8e4] bg-[#fcfdfc] p-3 dark:border-auth-border dark:bg-auth-background">
              <span className="relative grid size-14 shrink-0 place-items-center overflow-hidden rounded-full bg-auth-primary-soft text-sm font-extrabold text-auth-link">
                {photoPreview ? (
                  <Image
                    alt="Selected profile photo preview"
                    className="object-cover"
                    height={56}
                    src={photoPreview}
                    unoptimized
                    width={56}
                  />
                ) : (
                  initialsFor(displayName)
                )}
              </span>
              <div className="min-w-36 flex-1">
                <p className="text-xs font-bold text-auth-label">
                  Profile photo <span className="font-medium text-auth-muted">Optional</span>
                </p>
                <p className="mt-1 text-[11px] text-auth-muted">PNG or JPG · Max 5 MB</p>
              </div>
              <input
                accept="image/png,image/jpeg"
                className="sr-only"
                onChange={handlePhotoChange}
                ref={photoInput}
                type="file"
              />
              <button
                className="inline-flex min-h-9 items-center justify-center gap-2 rounded-lg border border-auth-border bg-white px-3 text-xs font-bold text-auth-secondary-foreground transition hover:bg-auth-surface-muted focus-visible:outline-2 focus-visible:outline-auth-focus dark:bg-auth-secondary-surface"
                onClick={() => photoInput.current?.click()}
                type="button"
              >
                <ImagePlus aria-hidden="true" size={15} />
                Choose photo
              </button>
              {photoError && (
                <p className="w-full text-xs font-medium text-red-600" role="alert">
                  {photoError}
                </p>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                autoComplete="name"
                icon="user"
                label="Display name"
                maxLength={60}
                name="displayName"
                onChange={(event) => setDisplayName(event.target.value)}
                placeholder="Your name"
                required
                value={displayName}
              />
              <TextField
                autoComplete="username"
                icon="user"
                label="Username"
                maxLength={30}
                minLength={3}
                name="username"
                onChange={(event) => setUsername(event.target.value)}
                pattern="[A-Za-z0-9_]{3,30}"
                placeholder="choose-a-username"
                required
                title="Use 3–30 letters, numbers, or underscores."
                value={username}
              />
            </div>
            <p className="-mt-3 text-[11px] text-auth-muted">
              Usernames are 3–30 characters and can use letters, numbers, and
              underscores.
            </p>

            <div className="flex flex-col gap-2">
              <label className="text-xs font-bold text-auth-label" htmlFor="profile-bio">
                Bio <span className="font-medium text-auth-muted">Optional</span>
              </label>
              <textarea
                className="min-h-28 resize-y rounded-xl border border-auth-border bg-auth-surface px-3.5 py-3 text-sm text-auth-input-foreground outline-none transition placeholder:text-auth-placeholder focus:border-auth-focus focus:shadow-[0_0_0_3px_var(--auth-focus-ring)]"
                id="profile-bio"
                maxLength={500}
                onChange={(event) => setBio(event.target.value)}
                placeholder="A short introduction about you and what you enjoy learning."
                value={bio}
              />
              <div className="flex justify-between gap-3 text-[11px] text-auth-muted">
                <span>Help other members get to know you.</span>
                <span>{bio.length}/500</span>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-xl bg-[#eef7f2] px-3.5 py-3 text-auth-secondary-foreground">
              <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-[#dbeee3] text-auth-link">
                <Sparkles aria-hidden="true" size={18} />
              </span>
              <div>
                <p className="text-xs font-bold">Set up your skill exchange</p>
                <p className="mt-0.5 text-[11px] leading-5 text-auth-muted">
                  Add at least one skill in each list to continue.
                </p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <SkillTagField
                label="I can share"
                onSkillsChange={setSharingSkills}
                placeholder="e.g. React"
                skills={sharingSkills}
              />
              <SkillTagField
                label="I want to learn"
                onSkillsChange={setLearningSkills}
                placeholder="e.g. Python"
                skills={learningSkills}
              />
            </div>
            {skillsError && (
              <p className="-mt-2 text-xs font-medium text-red-600" role="alert">
                {skillsError}
              </p>
            )}

            <div className="flex justify-end border-t border-auth-border-soft pt-5">
              <AuthButton type="submit">
                Continue to peer learning <ArrowRight aria-hidden="true" size={17} />
              </AuthButton>
            </div>
            <p className="text-center text-[11px] leading-5 text-auth-muted">
              UI preview only — this form does not save profile data yet.
            </p>
          </form>
        </section>
      </div>
    </main>
  );
}
