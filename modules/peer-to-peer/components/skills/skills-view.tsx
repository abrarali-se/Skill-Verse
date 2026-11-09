"use client";

import { Archive, Award, BarChart3, BookOpenCheck, CalendarDays, Eye, EyeOff, GraduationCap, Languages, MessageSquare, Pause, Pencil, Plus, RotateCcw, Search, ShieldAlert, Sparkles, Trash2, Users, Video } from "lucide-react";
import { AnimatePresence } from "motion/react";
import Link from "next/link";
import { useCallback, useMemo, useState } from "react";
import { toast } from "sonner";

import { ConfirmDialog, type ConfirmRequest } from "@/components/app-ui/confirm-dialog";
import { Badge, Card, EmptyState, ErrorNote, formatDate, PageHeader, RowsSkeleton, SegmentedTabs, StatCard } from "@/components/app-ui/primitives";
import { Select } from "@/components/app-ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { useApiData } from "@/lib/api-client";
import { appFetch } from "@/lib/app-api";
import { labelFor, listingStrength, POST_LANGUAGES, SESSION_FORMATS, SESSION_LENGTHS, SKILL_AVAILABILITY, type SkillListing } from "@/modules/peer-to-peer/lib/skills";
import { CardFrame, CardItem, ExchangeBox, Facts, LevelMeter, MiniStats, TypeTag } from "@/modules/peer-to-peer/components/cards/card-parts";
import { cn } from "@/lib/utils";

const TABS = ["All", "Teaching", "Learning", "Paused", "Archived"] as const;
type Tab = (typeof TABS)[number];

const SORTS = [
  { value: "newest", label: "Newest first" },
  { value: "demand", label: "Most in demand" },
  { value: "name", label: "Name A to Z" },
];

const availabilityText = (slots: string[]) => (slots.length ? slots.map((slot) => labelFor(SKILL_AVAILABILITY, slot)).join(", ") : "No times set");
const lengthText = (minutes: number) => labelFor(SESSION_LENGTHS, String(minutes));

interface SkillCardProps {
  item: SkillListing;
  onToggle: (item: SkillListing) => void;
  onDelete: (item: SkillListing) => void;
}

function SkillCard({ item, onToggle, onDelete }: SkillCardProps) {
  const teaching = item.type === "teach";
  const { score, tips } = listingStrength(item.type, item);
  const removed = item.moderation.status === "removed";
  const live = item.visibility === "public" && !removed;

  return (
    <CardItem>
      <CardFrame accent={item.type} className={cn(!live && "opacity-90")}>
        <Link className="flex flex-1 flex-col gap-3 p-4 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--primary-solid)" href={`/skills/${item.id}`}>
          <div className="flex items-center justify-between gap-2">
            <TypeTag mine type={item.type} />
            {removed ? (
              <Badge tone="danger"><ShieldAlert size={12} /> Taken down</Badge>
            ) : live ? (
              <span className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-(--success)"><span className="size-1.5 rounded-full bg-(--success)" /> Live</span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-(--text-muted)"><Pause size={12} /> Paused</span>
            )}
          </div>

          <div className="min-w-0">
            <h3 className="truncate font-heading text-[18px] leading-tight font-extrabold">{item.skillName}</h3>
            <p className="mt-0.5 truncate text-[12.5px] text-(--text-subtle)">{item.category}</p>
          </div>

          <p className={cn("line-clamp-2 min-h-10 text-[13.5px] leading-5", item.description ? "text-(--text-muted)" : "text-(--text-subtle) italic")}>
            {item.description || (teaching ? "Add a description so learners know what to expect." : "Add a goal so teachers know how to help.")}
          </p>

          <ExchangeBox empty={teaching ? "Say what you'd like to learn back" : "Say what you can teach back"} label={teaching ? "In return I'd like to learn" : "In return I can teach"} openToAny={item.openToAny} skills={item.exchange.map((skill) => skill.name)} />

          <Facts
            items={[
              { icon: BarChart3, label: <LevelMeter level={item.level} /> },
              ...(teaching && item.years !== null ? [{ icon: Award, label: `${item.years} ${item.years === 1 ? "year" : "years"}` }] : []),
              { icon: CalendarDays, label: availabilityText(item.availability) },
              { icon: item.format === "chat" ? MessageSquare : Video, label: `${labelFor(SESSION_FORMATS, item.format)} · ${lengthText(item.sessionMinutes)}` },
              { icon: Languages, label: item.languages.map((language) => labelFor(POST_LANGUAGES, language)).join(", ") },
            ]}
          />

          <MiniStats items={[{ label: teaching ? "Want this" : "Can teach", value: item.stats.demand }, { label: "Views", value: item.stats.views }, { label: "Requests", value: item.stats.requests }]} />

          <div>
            <div className="mb-1 flex items-center justify-between text-[12px]">
              <span className="font-semibold text-(--text-muted)">Post strength</span>
              <span className="font-bold tabular-nums">{score}%</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-(--surface-3)">
              <span className={cn("block h-full rounded-full transition-[width] duration-500 ease-smooth", score >= 80 ? "bg-(--primary-solid)" : "bg-(--warning)")} style={{ width: `${score}%` }} />
            </div>
            {tips[0] && <p className="mt-1.5 truncate text-[12px] text-(--text-subtle)" title={tips.join(" ")}>Tip: {tips[0]}</p>}
          </div>
        </Link>

        <footer className="flex items-center justify-between gap-2 border-t border-(--line) px-4 py-2.5">
          <label className="flex cursor-pointer items-center gap-2 text-[12.5px] font-medium text-(--text-muted)">
            <Switch
              aria-label={item.visibility === "public" ? `Pause ${item.skillName}` : `Make ${item.skillName} live`}
              checked={live}
              disabled={removed}
              onCheckedChange={() => onToggle(item)}
              size="sm"
            />
            {removed ? (
              <span className="inline-flex items-center gap-1 text-(--danger)" title={item.moderation.reason ?? undefined}>Taken down by an admin</span>
            ) : live ? (
              <span className="inline-flex items-center gap-1"><Eye size={13} /> Shown in matches</span>
            ) : (
              <span className="inline-flex items-center gap-1"><EyeOff size={13} /> Hidden</span>
            )}
          </label>
          <span className="flex items-center gap-0.5">
            <Button asChild size="icon-sm" variant="ghost">
              <Link aria-label={`Edit ${item.skillName}`} href={`/skills/${item.id}/edit`} title="Edit">
                <Pencil size={15} />
              </Link>
            </Button>
            <Button aria-label={`Remove ${item.skillName}`} onClick={() => onDelete(item)} size="icon-sm" title="Remove" type="button" variant="ghost">
              <Trash2 size={15} />
            </Button>
          </span>
        </footer>
      </CardFrame>
    </CardItem>
  );
}

/** Skills the user removed. They keep their history, and can come back with one click. */
function ArchivedList({ query, onRestored }: { query: string; onRestored: () => void }) {
  const load = useCallback(() => appFetch<SkillListing[]>("/api/me/skills?archived=1"), []);
  const { data, error, loading, reload } = useApiData(load, "/api/me/skills?archived=1");
  const [busyId, setBusyId] = useState<string | null>(null);
  const search = query.trim().toLowerCase();
  const items = (data ?? []).filter((item) => !search || `${item.skillName} ${item.category}`.toLowerCase().includes(search));

  async function restore(item: SkillListing) {
    setBusyId(item.id);
    try {
      await appFetch(`/api/me/skills/${item.id}/restore`, { method: "POST" });
      toast.success(`${item.skillName} is back in your skills.`);
      await reload();
      onRestored();
    } catch (restoreError) {
      toast.error(restoreError instanceof Error ? restoreError.message : "That didn't work. Please try again.");
    } finally {
      setBusyId(null);
    }
  }

  if (error) return <ErrorNote message={error} />;
  if (loading && !data) return <Card><RowsSkeleton label="Loading archived skills" rows={3} /></Card>;
  if (items.length === 0) return <Card><EmptyState icon={Archive} text="Skills you remove are kept here, with their history." title="Nothing archived" /></Card>;

  return (
    <Card>
      <ul className="divide-y divide-(--line)">
        {items.map((item) => (
          <li className="flex items-center gap-3 px-4 py-3" key={item.id}>
            <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-(--surface-3) text-(--text-muted)">{item.type === "teach" ? <Sparkles size={16} /> : <GraduationCap size={16} />}</span>
            <span className="grid min-w-0 flex-1">
              <strong className="truncate text-sm font-bold">{item.skillName}</strong>
              <small className="text-[12.5px] text-(--text-muted)">{item.type === "teach" ? "Teaching" : "Learning"} · archived {item.archivedAt ? formatDate(item.archivedAt) : ""}</small>
            </span>
            <Button disabled={busyId === item.id} onClick={() => void restore(item)} size="sm" type="button" variant="outline"><RotateCcw size={14} /> Restore</Button>
          </li>
        ))}
      </ul>
    </Card>
  );
}

export function SkillsView() {
  const load = useCallback(() => appFetch<SkillListing[]>("/api/me/skills"), []);
  const { data, setData, error, loading, reload } = useApiData(load, "/api/me/skills");
  const [tab, setTab] = useState<Tab>("All");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("newest");
  const [confirm, setConfirm] = useState<ConfirmRequest | null>(null);

  const listings = useMemo(() => data ?? [], [data]);

  const visible = useMemo(() => {
    const search = query.trim().toLowerCase();
    const filtered = listings.filter(
      (item) =>
        (tab === "All" ||
          (tab === "Teaching" && item.type === "teach") ||
          (tab === "Learning" && (item.type === "learn" || item.exchangeSkillIds.length > 0 || item.openToAny)) ||
          (tab === "Paused" && item.visibility === "hidden")) &&
        (!search || `${item.skillName} ${item.category}`.toLowerCase().includes(search)),
    );

    return [...filtered].sort((a, b) => {
      if (sort === "name") return a.skillName.localeCompare(b.skillName);
      if (sort === "demand") return b.stats.demand - a.stats.demand;
      return b.createdAt.localeCompare(a.createdAt);
    });
  }, [listings, tab, query, sort]);

  async function toggleVisibility(item: SkillListing) {
    const next = item.visibility === "public" ? "hidden" : "public";
    const update = (visibility: SkillListing["visibility"]) =>
      setData((current) => (current ?? []).map((row) => (row.id === item.id ? { ...row, visibility } : row)));

    update(next);
    try {
      await appFetch(`/api/me/skills/${item.id}`, { method: "PATCH", body: { visibility: next } });
      toast.success(next === "public" ? `${item.skillName} is visible again.` : `${item.skillName} is now hidden.`);
    } catch (toggleError) {
      update(item.visibility);
      toast.error(toggleError instanceof Error ? toggleError.message : "That didn't work. Please try again.");
    }
  }

  function askDelete(item: SkillListing) {
    setConfirm({
      title: `Remove ${item.skillName}?`,
      description: "It moves to Archived, so swaps that used it keep their history. You can restore it at any time.",
      confirmLabel: "Remove skill",
      danger: true,
      onConfirm: async () => {
        try {
          await appFetch(`/api/me/skills/${item.id}`, { method: "DELETE" });
          setData((current) => (current ?? []).filter((row) => row.id !== item.id));
          toast.success(`${item.skillName} was archived.`);
        } catch (deleteError) {
          toast.error(deleteError instanceof Error ? deleteError.message : "That didn't work. Please try again.");
        }
      },
    });
  }

  const teaching = listings.filter((item) => item.type === "teach").length;
  const hidden = listings.filter((item) => item.visibility === "hidden").length;
  const demand = listings.filter((item) => item.type === "teach").reduce((sum, item) => sum + item.stats.demand, 0);

  return (
    <>
      <PageHeader
        actions={
          <Button asChild>
            <Link href="/skills/new">
              <Plus size={16} /> Create a swap post
            </Link>
          </Button>
        }
        description="Each post says what you teach and what you want to learn back. Matching uses both sides."
        title="My swap posts"
      />

      {error && <ErrorNote message={error} />}
      {loading && !data && (
        <Card>
          <RowsSkeleton label="Loading your skills" rows={6} />
        </Card>
      )}

      {data && listings.length === 0 && (
        <Card>
          <EmptyState icon={BookOpenCheck} text="Say one thing you can teach, and what you would like to learn back. For example: teach Python, learn C++." title="No swap posts yet" />
          <div className="flex flex-wrap justify-center gap-2 pb-10">
            <Button asChild>
              <Link href="/skills/new"><Plus size={16} /> Create your first post</Link>
            </Button>
          </div>
        </Card>
      )}

      {data && listings.length > 0 && (
        <>
          <div className="mb-4 grid grid-cols-2 gap-3 xl:grid-cols-4">
            <StatCard icon={Sparkles} label="Teaching" note="Skills you offer" value={teaching} />
            <StatCard icon={GraduationCap} label="Learning" note="Skills you want back" value={new Set(listings.flatMap((item) => (item.type === "learn" ? [item.skillId] : item.exchangeSkillIds))).size} />
            <StatCard icon={EyeOff} label="Paused" note="Not shown to others" value={hidden} />
            <StatCard icon={Users} label="In demand" note="People want what you teach" value={demand} />
          </div>

          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <SegmentedTabs id="skills" label="Filter skills" onChange={setTab} tabs={TABS} value={tab} />
            <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
              <span className="relative min-w-0 flex-1 sm:w-56 sm:flex-none">
                <Search className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-(--text-subtle)" size={15} />
                <Input aria-label="Search your skills" className="h-10 pl-9" onChange={(event) => setQuery(event.target.value)} placeholder="Search" type="search" value={query} />
              </span>
              <Select ariaLabel="Sort skills" className="w-40" onChange={setSort} options={SORTS} value={sort} />
            </div>
          </div>

          {tab === "Archived" ? (
            <ArchivedList onRestored={() => void reload()} query={query} />
          ) : visible.length === 0 ? (
            <Card>
              <EmptyState icon={Search} text="Try a different search or filter." title="No skills found" />
            </Card>
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              <AnimatePresence initial={false} mode="popLayout">
                {visible.map((item) => (
                  <SkillCard item={item} key={item.id} onDelete={askDelete} onToggle={(row) => void toggleVisibility(row)} />
                ))}
              </AnimatePresence>
            </ul>
          )}
        </>
      )}

      <ConfirmDialog onClose={() => setConfirm(null)} request={confirm} />
    </>
  );
}
