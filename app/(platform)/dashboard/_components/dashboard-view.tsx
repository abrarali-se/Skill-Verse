"use client";

import { ArrowLeftRight, CheckCircle2, Clock3, Plus, Search, Star } from "lucide-react";
import Link from "next/link";
import { useCallback } from "react";

import { Badge, Card, ErrorNote, RowsSkeleton, StatCard } from "@/components/app-ui/primitives";
import { Button } from "@/components/ui/button";
import { useApiData } from "@/lib/api-client";
import { appFetch } from "@/lib/app-api";
import { useAppUser } from "@/shared/auth/app-user-context";
import { Overview, firstName, hours } from "./overview";
import { BalanceCard, ProgressCard, SetupCard } from "./progress-cards";
import { ActivityCard, SkillsCard, UpNextCard } from "./activity-cards";

export function DashboardView() {
  const user = useAppUser();
  const load = useCallback(() => appFetch<Overview>("/api/me/overview"), []);
  const { data, error, loading } = useApiData(load, "/api/me/overview");
  const isNew = Boolean(data && data.totals.activeSwaps === 0 && data.totals.completedSessions === 0);
  const today = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long" }).format(new Date());

  return (
    <>
      <header className="mb-4 flex flex-wrap items-end justify-between gap-3 sm:mb-6 sm:gap-4">
        <div className="min-w-0">
          {/* Data only loads in the browser, so the date always uses the visitor's own time zone. */}
          <p className="min-h-5 text-[12.5px] font-semibold text-(--text-muted) sm:text-[13px]">{data ? today : ""}</p>
          <h1 className="mt-0.5 font-heading text-[1.4rem] sm:text-[clamp(1.5rem,2.6vw,1.9rem)] leading-tight font-extrabold tracking-[-0.02em] wrap-anywhere">
            {isNew ? `Welcome to Skill-Verse, ${firstName(user.name)}` : `Welcome back, ${firstName(user.name)}`}
          </h1>
        </div>
        {/* Two equal buttons across the width on phones, side by side on the right on wider screens. */}
        <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto">
          <Button asChild variant="outline"><Link href="/matches"><Search size={16} /> Find matches</Link></Button>
          <Button asChild><Link href="/skills/new"><Plus size={16} /> Add a skill</Link></Button>
        </div>
      </header>

      {error && <ErrorNote message={error} />}
      {loading && !data && <Card><RowsSkeleton label="Loading your dashboard" rows={6} /></Card>}

      {data && (
        <div className="grid gap-4">
          <div className="grid grid-cols-2 gap-2.5 sm:gap-3 xl:grid-cols-4">
            <Link className="rounded-xl focus-visible:outline-2 focus-visible:outline-(--primary-solid)" href="/messages"><StatCard icon={ArrowLeftRight} label="Active swaps" note={data.totals.sentRequests ? `${data.totals.sentRequests} sent, waiting` : "Swaps you're in now"} value={data.totals.activeSwaps} /></Link>
            <StatCard icon={CheckCircle2} label="Sessions done" note={`${hours(data.totals.taughtMinutes + data.totals.learnedMinutes)} of learning together`} value={data.totals.completedSessions} />
            <StatCard icon={Star} label="Reviews" note={data.totals.reviews ? `${data.totals.rating.toFixed(1)} average rating` : "No reviews yet"} value={data.totals.reviews} />
            <Link className="rounded-xl focus-visible:outline-2 focus-visible:outline-(--primary-solid)" href="/matches"><StatCard icon={Clock3} label="Want your skills" note="People learning what you teach" value={data.totals.demand} /></Link>
          </div>

          <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
            <div className="grid min-w-0 gap-4">
              <ProgressCard data={data} />
              <ActivityCard weeks={data.weeks} />
              <SkillsCard listings={data.listings} />
            </div>
            {/* On phones "Up next" leads, since it is what someone opens the app to check. */}
            <div className="grid min-w-0 gap-4 max-xl:order-first">
              <UpNextCard data={data} />
              <SetupCard checklist={data.checklist} />
              <BalanceCard totals={data.totals} />
              {isNew && (
                <Card className="p-5">
                  <div className="flex items-center gap-2">
                    <h2 className="font-heading text-base font-extrabold">How a swap works</h2>
                    <Badge tone="primary">New</Badge>
                  </div>
                  <ol className="mt-3 grid gap-2 text-[13.5px] text-(--text-muted)">
                    {["List what you teach and want to learn", "Get matched and send a request", "Plan goals and sessions in the chat", "Complete sessions and review each other"].map((text, index) => (
                      <li className="flex gap-2.5" key={text}><span className="grid size-5 shrink-0 place-items-center rounded-full bg-(--surface-3) text-[11px] font-bold text-(--text)">{index + 1}</span>{text}</li>
                    ))}
                  </ol>
                </Card>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
