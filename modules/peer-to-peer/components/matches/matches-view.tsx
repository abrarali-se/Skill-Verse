"use client";

import { ArrowLeftRight, ArrowRight, BookOpenCheck, GraduationCap, Plus, Search, SlidersHorizontal, Sparkles, type LucideIcon } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useCallback, useMemo, useState } from "react";

import { Badge, Card, EmptyState, ErrorNote, PageHeader, RowsSkeleton } from "@/components/app-ui/primitives";
import { Select } from "@/components/app-ui/select";
import { BottomSheet, ChipGroup } from "@/components/app-ui/sheet";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { refreshData, useApiData } from "@/lib/api-client";
import { appFetch } from "@/lib/app-api";
import { labelFor, SKILL_LEVELS, type SkillLevel } from "@/modules/peer-to-peer/lib/skills";
import { relevanceLabel, type SkillRef, type SwapMatch } from "@/modules/peer-to-peer/lib/swaps";
import { PairBadge, PersonAvatar, TrustLine } from "@/modules/peer-to-peer/components/people/person-bits";
import { PersonDrawer } from "@/modules/peer-to-peer/components/people/person-drawer";
import { CardFrame, CardItem, ScoreRing } from "@/modules/peer-to-peer/components/cards/card-parts";
import { RequestModal, type RequestTarget } from "@/modules/peer-to-peer/components/swaps/request-modal";

const SORTS = [
  { value: "score", label: "Best match" },
  { value: "trust", label: "Highest Trust Score" },
  { value: "online", label: "Online first" },
];
const TRUST_OPTIONS = [
  { value: "0", label: "Any Trust Score" },
  { value: "40", label: "40 and above" },
  { value: "60", label: "60 and above" },
  { value: "80", label: "80 and above" },
];

function SkillChips({ label, icon: Icon, skills, empty }: { label: string; icon: LucideIcon; skills: SkillRef[]; empty: string }) {
  return (
    <div className="min-w-0 rounded-xl border border-(--line) bg-(--surface-2) p-2.5">
      <p className="mb-1.5 flex items-center gap-1.5 text-[11.5px] font-semibold text-(--text-subtle)"><Icon className="text-(--primary-text)" size={12} /> {label}</p>
      {skills.length ? (
        <ul className="grid gap-1">
          {skills.slice(0, 3).map((skill) => (
            <li className="flex items-center justify-between gap-2 rounded-md bg-(--surface) px-2 py-1 text-[12.5px]" key={skill.skillId}>
              <span className="truncate font-semibold">{skill.name}</span>
              <span className="shrink-0 text-[11px] text-(--text-subtle)">{labelFor(SKILL_LEVELS, skill.level)}</span>
            </li>
          ))}
          {skills.length > 3 && <li className="px-2 text-[12px] text-(--text-muted)">+{skills.length - 3} more</li>}
        </ul>
      ) : (
        <p className="text-[12.5px] text-(--text-muted)">{empty}</p>
      )}
    </div>
  );
}

function MatchCard({ match, onOpen, onRequest }: { match: SwapMatch; onOpen: () => void; onRequest: () => void }) {
  const relevance = relevanceLabel(match.score);
  const [why, setWhy] = useState(false);
  const first = match.person.name.split(" ")[0];

  return (
    <CardItem>
      <CardFrame>
        <div className="flex items-start gap-3 p-4 pb-0">
          <button aria-label={`View ${match.person.name}`} className="rounded-full" onClick={onOpen} type="button"><PersonAvatar person={match.person} /></button>
          <span className="grid min-w-0 flex-1">
            <button className="truncate text-left text-sm font-bold hover:underline" onClick={onOpen} type="button">{match.person.name}</button>
            <TrustLine person={match.person} />
            <span className="mt-1">
              {match.tier === "full" ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-(--success-soft) px-2 py-0.5 text-[11.5px] font-bold text-(--success)"><ArrowLeftRight size={11} /> Two-way match</span>
              ) : (
                <Badge tone={relevance.tone}>One-way · {relevance.label}</Badge>
              )}
            </span>
          </span>
          <button aria-expanded={why} className="grid justify-items-center gap-0.5 rounded-lg p-0.5 transition-colors duration-150 hover:bg-(--surface-2)" onClick={() => setWhy((value) => !value)} title="See how this score is worked out" type="button">
            <ScoreRing value={match.score} />
            <small className="text-[10.5px] font-semibold text-(--primary-text) underline decoration-dotted underline-offset-2">why?</small>
          </button>
        </div>

        <AnimatePresence initial={false}>
          {why && (
            <motion.div animate={{ height: "auto", opacity: 1 }} className="overflow-hidden" exit={{ height: 0, opacity: 0 }} initial={{ height: 0, opacity: 0 }} transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}>
              <dl className="mx-4 mt-3 grid gap-1.5 rounded-xl border border-(--line) bg-(--surface-2) p-3 text-[12px]">
                {match.reasons.map((reason) => (
                  <div className="grid grid-cols-[minmax(0,1fr)_5rem_2.25rem] items-center gap-2" key={reason.label}>
                    <dt className="truncate text-(--text-muted)" title={`Counts for ${Math.round(reason.weight * 100)}% of the score`}>{reason.label} <span className="text-(--text-subtle)">· {Math.round(reason.weight * 100)}%</span></dt>
                    <span aria-hidden className="h-1.5 overflow-hidden rounded-full bg-(--surface-3)"><span className="block h-full rounded-full bg-(--primary-solid)" style={{ width: `${reason.value}%` }} /></span>
                    <dd className="text-right font-semibold tabular-nums">{reason.value}</dd>
                  </div>
                ))}
              </dl>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex flex-1 flex-col gap-2.5 p-4">
          <SkillChips empty={`Nothing on ${first}'s list yet`} icon={Sparkles} label={`You teach ${first}`} skills={match.youTeach} />
          <SkillChips empty="Nothing on your list yet" icon={GraduationCap} label={`${first} teaches you`} skills={match.youLearn} />
          {match.viaOpen && <p className="text-xs text-(--text-muted)">Works because one of you is open to learning anything in return.</p>}

          <div className="mt-auto flex items-center gap-2 pt-1">
            {match.pairStatus === "none" ? (
              <>
                <Button className="flex-1" onClick={onOpen} size="sm" type="button" variant="outline">Profile</Button>
                <Button className="flex-1" onClick={onRequest} size="sm" type="button"><ArrowLeftRight size={14} /> Request swap</Button>
              </>
            ) : (
              <>
                <PairBadge status={match.pairStatus} />
                <Button asChild className="ml-auto" size="sm" variant="ghost">
                  <Link href="/swaps">Open <ArrowRight size={14} /></Link>
                </Button>
              </>
            )}
          </div>
        </div>
      </CardFrame>
    </CardItem>
  );
}

function Section({ icon: Icon, title, text, matches, onOpen, onRequest }: { icon: LucideIcon; title: string; text: string; matches: SwapMatch[]; onOpen: (match: SwapMatch) => void; onRequest: (match: SwapMatch) => void }) {
  return (
    <section>
      <header className="mb-3 flex items-center gap-2.5">
        <span className="grid size-8 place-items-center rounded-lg bg-(--primary-soft) text-(--on-primary-soft)"><Icon size={16} /></span>
        <span className="grid">
          <h2 className="font-heading text-base font-extrabold">{title} <span className="font-semibold text-(--text-subtle)">{matches.length}</span></h2>
          <small className="text-[13px] text-(--text-muted)">{text}</small>
        </span>
      </header>
      {matches.length ? (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <AnimatePresence initial={false}>
            {matches.map((match) => <MatchCard key={match.person.id} match={match} onOpen={() => onOpen(match)} onRequest={() => onRequest(match)} />)}
          </AnimatePresence>
        </ul>
      ) : (
        <p className="rounded-xl border border-dashed border-(--line-strong) p-6 text-center text-[13px] text-(--text-muted)">None right now.</p>
      )}
    </section>
  );
}

export function MatchesView() {
  const load = useCallback(() => appFetch<SwapMatch[]>("/api/matches"), []);
  const { data, error, loading } = useApiData(load, "/api/matches");
  const loadSkills = useCallback(() => appFetch<{ length: number }[]>("/api/me/skills"), []);
  const { data: mySkills } = useApiData(loadSkills, "/api/me/skills");
  const [category, setCategory] = useState("");
  const [level, setLevel] = useState("");
  const [minTrust, setMinTrust] = useState("0");
  const [onlineOnly, setOnlineOnly] = useState(false);
  const [sort, setSort] = useState("score");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const filterCount = [category, level, minTrust !== "0", onlineOnly].filter(Boolean).length;
  const [personId, setPersonId] = useState<string | null>(null);
  const [requestTarget, setRequestTarget] = useState<RequestTarget | null>(null);

  const categories = useMemo(() => [...new Set((data ?? []).flatMap((match) => [...match.youTeach, ...match.youLearn].map((skill) => skill.category)))].sort(), [data]);

  const visible = useMemo(() => {
    const keep = (match: SwapMatch) => {
      const skills = [...match.youTeach, ...match.youLearn];
      return (
        (!category || skills.some((skill) => skill.category === category)) &&
        (!level || skills.some((skill) => skill.level === (level as SkillLevel))) &&
        match.person.trust >= Number(minTrust) &&
        (!onlineOnly || match.person.online)
      );
    };
    const order = (a: SwapMatch, b: SwapMatch) =>
      sort === "trust" ? b.person.trust - a.person.trust : sort === "online" ? Number(b.person.online) - Number(a.person.online) || b.score - a.score : b.score - a.score;

    return (data ?? []).filter(keep).sort(order);
  }, [data, category, level, minTrust, onlineOnly, sort]);

  function requestFor(match: SwapMatch) {
    setRequestTarget({
      personId: match.person.id,
      personName: match.person.name,
      teachSkillId: match.youTeach[0]?.skillId,
      learnSkillId: match.youLearn[0]?.skillId,
    });
  }

  const noSkills = mySkills && mySkills.length === 0;

  return (
    <>
      <PageHeader
        actions={
          <Button asChild className="max-sm:hidden" variant="outline">
            <Link href="/explore"><Search size={16} /> Browse everyone</Link>
          </Button>
        }
        description="People whose skills fit yours. This updates when you or they change skills."
        title="Find matches"
      />

      {error && <ErrorNote message={error} />}
      {loading && !data && <Card><RowsSkeleton label="Finding matches" rows={6} /></Card>}

      {data && noSkills && (
        <Card>
          <EmptyState icon={BookOpenCheck} text="List what you can teach and what you want to learn, and matches will appear here." title="Add your skills first" />
          <div className="flex justify-center pb-10">
            <Button asChild><Link href="/skills/new"><Plus size={16} /> Add a skill</Link></Button>
          </div>
        </Card>
      )}

      {data && !noSkills && (
        <>
          {/* Phones: sort chips in one row and a Filters button; the rest lives in a sheet. */}
          <div className="mb-4 flex items-center gap-2 sm:hidden">
            <div aria-label="Sort" className="flex min-w-0 flex-1 gap-1.5 overflow-x-auto [scrollbar-width:none]" role="group">
              {SORTS.map((option) => (
                <button
                  aria-pressed={sort === option.value}
                  className={cn("h-9 shrink-0 rounded-full border px-3.5 text-[13px] font-semibold transition-colors duration-150", sort === option.value ? "border-transparent bg-(--primary-solid) text-(--on-primary)" : "border-(--line-strong) bg-(--surface)")}
                  key={option.value}
                  onClick={() => setSort(option.value)}
                  type="button"
                >
                  {option.label}
                </button>
              ))}
            </div>
            <Button aria-label={filterCount ? `Filters, ${filterCount} on` : "Filters"} className="relative size-9 shrink-0 rounded-full" onClick={() => setFiltersOpen(true)} size="icon" type="button" variant="outline">
              <SlidersHorizontal size={16} />
              {filterCount > 0 && <span className="absolute -top-1 -right-1 grid size-4.5 place-items-center rounded-full bg-(--primary-solid) text-[10.5px] font-bold text-(--on-primary)">{filterCount}</span>}
            </Button>
          </div>
          <BottomSheet
            footer={
              <div className="flex gap-2">
                <Button className="flex-1" disabled={!filterCount} onClick={() => { setCategory(""); setLevel(""); setMinTrust("0"); setOnlineOnly(false); }} type="button" variant="outline">Clear</Button>
                <Button className="flex-1" onClick={() => setFiltersOpen(false)} type="button">Show {visible.length} {visible.length === 1 ? "match" : "matches"}</Button>
              </div>
            }
            onClose={() => setFiltersOpen(false)}
            open={filtersOpen}
            title="Filters"
          >
            <div className="grid gap-5">
              <label className="flex items-center justify-between gap-3 text-[13px] font-bold">
                Online now
                <Switch checked={onlineOnly} onCheckedChange={setOnlineOnly} />
              </label>
              <ChipGroup label="Trust Score" onChange={(value) => setMinTrust(value || "0")} options={TRUST_OPTIONS.filter((option) => option.value !== "0")} value={minTrust === "0" ? "" : minTrust} />
              <ChipGroup label="Level" onChange={setLevel} options={SKILL_LEVELS} value={level} />
              {categories.length > 0 && <ChipGroup label="Category" onChange={setCategory} options={categories.map((name) => ({ value: name, label: name }))} value={category} />}
            </div>
          </BottomSheet>

          <div className="mb-5 hidden items-end gap-3 sm:grid sm:grid-cols-2 lg:grid-cols-[repeat(4,minmax(0,1fr))_auto]">
            <Select ariaLabel="Category" onChange={setCategory} options={[{ value: "", label: "All categories" }, ...categories]} value={category} />
            <Select ariaLabel="Level" onChange={setLevel} options={[{ value: "", label: "Any level" }, ...SKILL_LEVELS]} value={level} />
            <Select ariaLabel="Trust Score" onChange={setMinTrust} options={TRUST_OPTIONS} value={minTrust} />
            <Select ariaLabel="Sort" onChange={setSort} options={SORTS} value={sort} />
            <label className="flex h-10 cursor-pointer items-center gap-2 text-[13px] font-medium text-(--text-muted)">
              <Switch checked={onlineOnly} onCheckedChange={setOnlineOnly} size="sm" /> Online now
            </label>
          </div>

          {data.length === 0 ? (
            <Card>
              <EmptyState icon={Sparkles} text="Nobody matches your skills yet. You'll get a notification when someone does." title="No matches yet" />
            </Card>
          ) : (
            <div className="grid gap-8">
              <Section icon={ArrowLeftRight} matches={visible.filter((match) => match.tier === "full")} onOpen={(match) => setPersonId(match.person.id)} onRequest={requestFor} text="You each teach what the other wants to learn." title="Full matches" />
              <Section icon={Sparkles} matches={visible.filter((match) => match.tier === "partial")} onOpen={(match) => setPersonId(match.person.id)} onRequest={requestFor} text="Only one direction matches so far." title="Partial matches" />
            </div>
          )}
        </>
      )}

      <PersonDrawer
        onClose={() => setPersonId(null)}
        onRequest={(profile) => {
          setPersonId(null);
          const match = data?.find((item) => item.person.id === profile.person.id);
          if (match) requestFor(match);
          else setRequestTarget({ personId: profile.person.id, personName: profile.person.name });
        }}
        personId={personId}
      />
      <RequestModal onClose={() => setRequestTarget(null)} onSent={() => void refreshData()} target={requestTarget} />
    </>
  );
}
