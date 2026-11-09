"use client";

import { ArrowRight, BookOpenCheck, CalendarClock, Check, CheckCircle2, Eye, EyeOff, GraduationCap, Inbox, Plus, ShieldCheck, Sparkles, Users } from "lucide-react";
import Link from "next/link";
import { useCallback } from "react";

import { Badge, Card, CardHeader, EmptyState, ErrorNote, RowsSkeleton, StatCard } from "@/components/app-ui/primitives";
import { Button } from "@/components/ui/button";
import { useApiData } from "@/lib/api-client";
import { appFetch } from "@/lib/app-api";
import type { SkillListing } from "@/modules/peer-to-peer/lib/skills";
import { cn } from "@/lib/utils";
import { useAppUser } from "@/shared/auth/app-user-context";

interface Overview {
  checklist: {
    emailVerified: boolean;
    hasPhoto: boolean;
    hasAbout: boolean;
    hasTeachSkill: boolean;
    hasLearnSkill: boolean;
    hasAvailability: boolean;
  };
  totals: {
    teaching: number;
    learning: number;
    demand: number;
    pendingRequests: number;
    upcomingSessions: number;
    trust: number;
  };
  listings: SkillListing[];
}

function setupSteps(checklist: Overview["checklist"]) {
  return [
    { done: checklist.hasTeachSkill, title: "List a skill you can teach", text: "This is what you offer in a swap.", href: "/skills/new", action: "Create post" },
    { done: checklist.hasLearnSkill, title: "Say what you want to learn back", text: "Matching pairs you with people who teach it.", href: "/skills", action: "Open posts" },
    { done: checklist.hasAvailability, title: "Say when you're free", text: "Add availability to one of your skills.", href: "/skills", action: "Open skills" },
    { done: checklist.hasAbout, title: "Introduce yourself", text: "A headline or short bio builds trust.", href: "/account/profile", action: "Edit profile" },
    { done: checklist.hasPhoto, title: "Add a profile picture", text: "People respond more to a real face.", href: "/account/profile", action: "Add photo" },
    { done: checklist.emailVerified, title: "Verify your email", text: "Needed to keep your account safe.", href: "/account/security", action: "Check" },
  ];
}

function SetupCard({ checklist }: { checklist: Overview["checklist"] }) {
  const steps = setupSteps(checklist);
  const doneCount = steps.filter((step) => step.done).length;
  const nextIndex = steps.findIndex((step) => !step.done);

  if (nextIndex === -1) return null;

  return (
    <Card>
      <div className="border-b border-(--line) p-5">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="font-heading text-base font-extrabold">Get your account ready</h2>
          <span className="text-[13px] font-semibold text-(--text-muted) tabular-nums">
            {doneCount} of {steps.length} done
          </span>
        </div>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-(--surface-3)">
          <span className="block h-full rounded-full bg-(--primary-solid) transition-[width] duration-700 ease-smooth" style={{ width: `${(doneCount / steps.length) * 100}%` }} />
        </div>
      </div>

      <ul className="divide-y divide-(--line)">
        {steps.map((step, index) => (
          <li key={step.title}>
            <div className={cn("flex items-center gap-3.5 px-5 py-3.5 transition-colors duration-150", index === nextIndex && "bg-(--surface-2)")}>
              <span
                className={cn(
                  "grid size-6 shrink-0 place-items-center rounded-full border text-[11px] font-bold",
                  step.done ? "border-transparent bg-(--primary-solid) text-(--on-primary)" : "border-(--line-strong) text-(--text-muted)",
                )}
              >
                {step.done ? <Check size={13} strokeWidth={3} /> : index + 1}
              </span>
              <span className="grid min-w-0 flex-1">
                <strong className={cn("text-sm", step.done ? "font-medium text-(--text-subtle) line-through" : "font-bold")}>{step.title}</strong>
                {!step.done && <small className="text-[13px] text-(--text-muted)">{step.text}</small>}
              </span>
              {!step.done && (
                <Button asChild size="sm" variant={index === nextIndex ? "default" : "outline"}>
                  <Link href={step.href}>{step.action}</Link>
                </Button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function JourneyCard({ hasSkills }: { hasSkills: boolean }) {
  const stages = [
    { title: "List your skills", text: "What you can teach, and what you want to learn.", state: hasSkills ? "done" : "now", href: "/skills" },
    { title: "Find a match", text: "Get paired with someone whose skills mirror yours.", state: hasSkills ? "now" : "later", href: "/matches" },
    { title: "Send a swap request", text: "Once they accept, your swap room opens.", state: "later", href: "/swaps" },
    { title: "Learn together", text: "Chat, meet on video, then rate the session.", state: "later", href: undefined },
  ];

  return (
    <Card>
      <CardHeader description="How a skill swap works" title="Your path" />
      <ol className="p-5">
        {stages.map((stage, index) => (
          <li className="relative flex gap-3.5 pb-5 last:pb-0" key={stage.title}>
            {index < stages.length - 1 && <span aria-hidden="true" className={cn("absolute top-7 bottom-0 left-3 w-px", stage.state === "done" ? "bg-(--primary-solid)" : "bg-(--line-strong)")} />}
            <span
              className={cn(
                "relative grid size-6 shrink-0 place-items-center rounded-full border text-[11px] font-bold",
                stage.state === "done" && "border-transparent bg-(--primary-solid) text-(--on-primary)",
                stage.state === "now" && "border-(--primary-solid) text-(--primary-text)",
                (stage.state === "next" || stage.state === "later") && "border-(--line-strong) text-(--text-subtle)",
              )}
            >
              {stage.state === "done" ? <Check size={13} strokeWidth={3} /> : index + 1}
            </span>
            <span className="min-w-0">
              <span className="flex flex-wrap items-center gap-2">
                {stage.href && stage.state !== "later" ? (
                  <Link className="text-sm font-bold hover:underline" href={stage.href}>{stage.title}</Link>
                ) : (
                  <strong className={cn("text-sm font-bold", stage.state === "later" && "text-(--text-muted)")}>{stage.title}</strong>
                )}
                {stage.state === "now" && <Badge tone="primary">Start here</Badge>}
              </span>
              <small className="mt-0.5 block text-[13px] text-(--text-muted)">{stage.text}</small>
            </span>
          </li>
        ))}
      </ol>
    </Card>
  );
}

function SkillsSnapshot({ listings }: { listings: SkillListing[] }) {
  return (
    <Card>
      <CardHeader
        actions={
          <Link className="group inline-flex items-center gap-1 text-[13px] font-semibold text-(--primary-text) hover:underline" href="/skills">
            View all <ArrowRight className="transition-transform duration-200 group-hover:translate-x-0.5" size={13} />
          </Link>
        }
        title="My skills"
      />
      {listings.length === 0 ? (
        <EmptyState icon={BookOpenCheck} text="Add your first skill to start your path." title="No skills yet" />
      ) : (
        <ul className="divide-y divide-(--line)">
          {listings.map((item) => (
            <li key={item.id}>
              <Link className="flex items-center gap-3 px-5 py-3 transition-colors duration-150 hover:bg-(--surface-2)" href={`/skills/${item.id}`}>
                <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-(--primary-soft) text-(--on-primary-soft)">
                  {item.type === "teach" ? <Sparkles size={15} /> : <GraduationCap size={15} />}
                </span>
                <span className="grid min-w-0 flex-1">
                  <strong className="truncate text-sm font-bold">{item.skillName}</strong>
                  <small className="text-[12.5px] text-(--text-muted)">{item.type === "teach" ? "Can teach" : "Want to learn"}</small>
                </span>
                {item.stats.demand > 0 && (
                  <span className="hidden text-[12.5px] font-medium text-(--text-muted) sm:inline">
                    {item.stats.demand} {item.type === "teach" ? "want this" : "can teach"}
                  </span>
                )}
                {item.visibility === "public" ? <Eye aria-label="Visible" className="shrink-0 text-(--text-subtle)" size={15} /> : <EyeOff aria-label="Hidden" className="shrink-0 text-(--text-subtle)" size={15} />}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

const firstName = (name: string) => name.split(/\s+/)[0];

export function DashboardView() {
  const user = useAppUser();
  const load = useCallback(() => appFetch<Overview>("/api/me/overview"), []);
  const { data, error, loading } = useApiData(load, "/api/me/overview");
  const hasSkills = Boolean(data && data.totals.teaching + data.totals.learning > 0);
  const allDone = data ? setupSteps(data.checklist).every((step) => step.done) : false;

  return (
    <>
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="font-heading text-[clamp(1.5rem,2.6vw,1.9rem)] leading-tight font-extrabold tracking-[-0.02em] wrap-anywhere">
            {hasSkills || !data ? `Welcome back, ${firstName(user.name)}` : `Welcome to Skill-Verse, ${firstName(user.name)}`}
          </h1>
          <p className="mt-1 text-[15px] text-(--text-muted)">
            {allDone ? "Your account is ready. Keep your skills up to date." : "Here's what to do next. Go at your own pace."}
          </p>
        </div>
        <Button asChild>
          <Link href="/skills/new">
            <Plus size={16} /> Add a skill
          </Link>
        </Button>
      </header>

      {error && <ErrorNote message={error} />}

      {loading && !data && (
        <Card>
          <RowsSkeleton label="Loading your dashboard" rows={6} />
        </Card>
      )}

      {data && (
        <div className="grid gap-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard icon={BookOpenCheck} label="Skills listed" note={`${data.totals.teaching} to teach, ${data.totals.learning} to learn`} value={data.totals.teaching + data.totals.learning} />
            <Link className="rounded-xl focus-visible:outline-2 focus-visible:outline-(--primary-solid)" href="/matches"><StatCard icon={Users} label="Want your skills" note="People learning what you teach" value={data.totals.demand} /></Link>
            <Link className="rounded-xl focus-visible:outline-2 focus-visible:outline-(--primary-solid)" href="/swaps"><StatCard icon={Inbox} label="Swap requests" note="Waiting for your reply" value={data.totals.pendingRequests} /></Link>
            <StatCard icon={CalendarClock} label="Upcoming sessions" note="Already scheduled" value={data.totals.upcomingSessions} />
          </div>

          <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
            <div className="grid min-w-0 gap-4">
              <SetupCard checklist={data.checklist} />
              <SkillsSnapshot listings={data.listings} />
            </div>
            <div className="grid min-w-0 gap-4">
              <JourneyCard hasSkills={hasSkills} />
              <Card className="flex items-start gap-3.5 p-5">
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-(--primary-soft) text-(--on-primary-soft)">
                  <ShieldCheck size={17} />
                </span>
                <div className="min-w-0">
                  <h2 className="flex items-center gap-2 text-sm font-bold">
                    Trust score <span className="font-heading text-lg leading-none font-extrabold tabular-nums">{data.totals.trust}</span>
                  </h2>
                  <p className="mt-1 text-[13px] text-(--text-muted)">It grows as you complete sessions and get good ratings.</p>
                </div>
              </Card>
              {allDone && (
                <p className="flex items-center gap-2 text-[13px] text-(--text-muted)">
                  <CheckCircle2 className="text-(--primary-text)" size={15} /> Setup complete
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
