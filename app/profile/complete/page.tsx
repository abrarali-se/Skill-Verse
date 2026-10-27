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

function initialsFor(name: string) {
  return (
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "SV"
  );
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
      !skills.some((item) => item.toLowerCase() === skill.toLowerCase())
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
      <Label className="text-xs font-bold">
        {label} <span className="text-destructive">*</span>
      </Label>
      
      <div className="flex min-h-[48px] flex-wrap items-center gap-2 rounded-xl border border-input bg-background px-2.5 py-2 focus-within:border-ring focus-within:ring-1 focus-within:ring-ring">
        {skills.map((skill) => (
          <Badge
            key={skill}
            variant="secondary"
            className="flex max-w-full items-center gap-1 px-2.5 py-1.5 text-xs font-semibold"
          >
            <span className="truncate">{skill}</span>
            <button
              aria-label={`Remove ${skill}`}
              className="grid size-4 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-background/50 hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              onClick={() => onSkillsChange(skills.filter((item) => item !== skill))}
              type="button"
            >
              <X aria-hidden="true" size={12} />
            </button>
          </Badge>
        ))}
        
        <input
          aria-label={`Add a skill for ${label}`}
          className="min-w-[112px] flex-1 border-0 bg-transparent px-1 py-1 text-sm text-foreground outline-none placeholder:text-muted-foreground"
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={skills.length ? "Add another…" : placeholder}
          value={value}
        />
        
        {value.trim() && (
          <Button
            variant="ghost"
            size="sm"
            className="h-7 px-2 text-xs font-bold text-primary hover:text-primary"
            onClick={addSkill}
            type="button"
          >
            Add
          </Button>
        )}
      </div>
      <span className="text-[11px] leading-5 text-muted-foreground">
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
    [photoPreview]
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
    <main className="min-h-screen bg-muted/30 text-foreground">
      {/* Header */}
      <header className="flex h-[72px] items-center justify-between border-b border-border bg-background px-5 sm:px-8">
        <Link aria-label="Go to Skill-Verse home" className="flex items-center gap-2.5" href="/">
          <span className="grid size-9 place-items-center rounded-[11px] bg-primary text-primary-foreground">
            <BookOpen aria-hidden="true" size={20} />
          </span>
          <span className="font-heading text-lg font-extrabold tracking-tight">
            Skill<span className="text-primary">Verse</span>
          </span>
        </Link>
        <div className="flex items-center gap-3">
          <span className="hidden text-[10px] font-bold uppercase tracking-[0.8px] text-muted-foreground sm:inline-block sm:text-xs">
            Profile setup
          </span>
          <LogoutButton />
          <ThemeToggle />
        </div>
      </header>

      <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-8 sm:px-8 sm:py-12 lg:grid-cols-[minmax(230px,0.7fr)_minmax(0,1.3fr)] lg:gap-12 lg:py-16">
        
        {/* Left Sidebar */}
        <aside className="flex flex-col justify-between gap-7 lg:sticky lg:top-10 lg:h-fit">
          <div>
            <Badge variant="outline" className="mb-5 gap-2 border-primary/30 bg-primary/5 px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.8px] text-primary">
              <Sparkles aria-hidden="true" size={14} />
              One last step
            </Badge>
            <h1 className="mt-5 max-w-md font-heading text-3xl font-extrabold leading-tight tracking-[-1.2px] sm:text-4xl">
              Make Skill-Verse yours.
            </h1>
            <p className="mt-3 max-w-md text-sm leading-6 text-muted-foreground">
              Introduce yourself to the community and tell people what you can
              share and what you&apos;re excited to learn.
            </p>
          </div>

          <div className="rounded-2xl border bg-card p-5 shadow-sm">
            <div className="flex items-center justify-between text-xs font-bold">
              <span>Profile setup</span>
              <span className="text-primary">Final step</span>
            </div>
            <div
              aria-label="Profile setup progress"
              className="mt-3 h-2 overflow-hidden rounded-full bg-muted"
              role="img"
            >
              <div className="h-full w-3/4 rounded-full bg-primary" />
            </div>
            <div className="mt-5 space-y-4">
              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                <span className="grid size-6 place-items-center rounded-full bg-primary/10 text-primary">
                  <Check aria-hidden="true" size={14} />
                </span>
                Account details
              </div>
              <div className="flex items-center gap-3 text-xs font-bold text-foreground">
                <span className="grid size-6 place-items-center rounded-full bg-primary text-primary-foreground">
                  2
                </span>
                Your learning profile
              </div>
              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                <span className="grid size-6 place-items-center rounded-full bg-muted text-muted-foreground">
                  3
                </span>
                Discover your peers
              </div>
            </div>
          </div>

          <p className="hidden items-start gap-2 text-xs leading-5 text-muted-foreground lg:flex">
            <Info aria-hidden="true" className="mt-0.5 shrink-0 text-primary" size={15} />
            Your skills help us show you more relevant learning partners.
          </p>
        </aside>

        {/* Right Form Section */}
        <section className="min-w-0 rounded-2xl border bg-card p-5 shadow-sm sm:p-8">
          <div className="mb-7">
            <p className="text-[10px] font-extrabold uppercase tracking-[1px] text-primary">
              Your public profile
            </p>
            <h2 className="mt-1 font-heading text-xl font-bold tracking-tight sm:text-2xl">
              Tell us a little about you
            </h2>
            <p className="mt-2 text-xs leading-5 text-muted-foreground">
              You can update these details later. Fields marked with * are required.
            </p>
          </div>

          <form className="flex flex-col gap-5" onSubmit={handleSubmit}>
            
            {/* Photo Upload */}
            <div className="flex flex-wrap items-center gap-3 rounded-xl border bg-muted/30 p-3">
              <span className="relative grid size-14 shrink-0 place-items-center overflow-hidden rounded-full bg-primary/10 text-sm font-extrabold text-primary">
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
                <p className="text-xs font-bold">
                  Profile photo <span className="font-medium text-muted-foreground">Optional</span>
                </p>
                <p className="mt-1 text-[11px] text-muted-foreground">PNG or JPG · Max 5 MB</p>
              </div>
              <input
                accept="image/png,image/jpeg"
                className="sr-only"
                onChange={handlePhotoChange}
                ref={photoInput}
                type="file"
              />
              <Button
                variant="outline"
                size="sm"
                onClick={() => photoInput.current?.click()}
                type="button"
              >
                <ImagePlus aria-hidden="true" size={15} className="mr-2" />
                Choose photo
              </Button>
              {photoError && (
                <p className="w-full text-xs font-medium text-destructive" role="alert">
                  {photoError}
                </p>
              )}
            </div>

            {/* Name & Username */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="displayName">Display name <span className="text-destructive">*</span></Label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={16} />
                  <Input
                    autoComplete="name"
                    id="displayName"
                    maxLength={60}
                    name="displayName"
                    onChange={(event) => setDisplayName(event.target.value)}
                    placeholder="Your name"
                    required
                    value={displayName}
                    className="pl-9"
                  />
                </div>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="username">Username <span className="text-destructive">*</span></Label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={16} />
                  <Input
                    autoComplete="username"
                    id="username"
                    maxLength={30}
                    minLength={3}
                    name="username"
                    onChange={(event) => setUsername(event.target.value)}
                    pattern="[A-Za-z0-9_]{3,30}"
                    placeholder="choose-a-username"
                    required
                    title="Use 3–30 letters, numbers, or underscores."
                    value={username}
                    className="pl-9"
                  />
                </div>
              </div>
            </div>
            <p className="-mt-2 text-[11px] text-muted-foreground">
              Usernames are 3–30 characters and can use letters, numbers, and underscores.
            </p>

            {/* Bio */}
            <div className="flex flex-col gap-2">
              <Label htmlFor="profile-bio">
                Bio <span className="font-medium text-muted-foreground">Optional</span>
              </Label>
              <Textarea
                id="profile-bio"
                maxLength={500}
                onChange={(event) => setBio(event.target.value)}
                placeholder="A short introduction about you and what you enjoy learning."
                value={bio}
                className="min-h-[112px] resize-y"
              />
              <div className="flex justify-between gap-3 text-[11px] text-muted-foreground">
                <span>Help other members get to know you.</span>
                <span>{bio.length}/500</span>
              </div>
            </div>

            {/* Skill Setup Banner */}
            <div className="flex items-center gap-3 rounded-xl bg-primary/5 px-3.5 py-3 border border-primary/10">
              <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                <Sparkles aria-hidden="true" size={18} />
              </span>
              <div>
                <p className="text-xs font-bold">Set up your skill exchange</p>
                <p className="mt-0.5 text-[11px] leading-5 text-muted-foreground">
                  Add at least one skill in each list to continue.
                </p>
              </div>
            </div>

            {/* Skill Fields */}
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
              <p className="-mt-2 text-xs font-medium text-destructive" role="alert">
                {skillsError}
              </p>
            )}

            {/* Submit */}
            <div className="flex justify-end border-t pt-5">
              <Button type="submit" className="gap-2">
                Continue to peer learning <ArrowRight aria-hidden="true" size={17} />
              </Button>
            </div>
            
            <p className="text-center text-[11px] leading-5 text-muted-foreground">
              UI preview only — this form does not save profile data yet.
            </p>
          </form>
        </section>
      </div>
    </main>
  );
}