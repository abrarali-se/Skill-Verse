"use client";

import { ArrowLeftRight, Compass, GraduationCap, Search, Sparkles } from "lucide-react";
import { motion } from "motion/react";
import { useCallback, useEffect, useMemo, useState } from "react";

import { Badge, Card, EmptyState, ErrorNote, PageHeader, RowsSkeleton, SegmentedTabs } from "@/components/app-ui/primitives";
import { Select } from "@/components/app-ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { refreshData, useApiData } from "@/lib/api-client";
import { appFetch } from "@/lib/app-api";
import { labelFor, SESSION_FORMATS, SKILL_AVAILABILITY, SKILL_LEVELS, type SkillCatalog } from "@/modules/peer-to-peer/lib/skills";
import type { ExploreItem } from "@/modules/peer-to-peer/lib/swaps";
import { PersonAvatar, TrustLine } from "@/modules/peer-to-peer/components/people/person-bits";
import { PersonDrawer } from "@/modules/peer-to-peer/components/people/person-drawer";
import { RequestModal, type RequestTarget } from "@/modules/peer-to-peer/components/swaps/request-modal";

const TABS = ["All", "Offers", "Requests"] as const;
type Tab = (typeof TABS)[number];
const TAB_TYPES: Record<Tab, string> = { All: "all", Offers: "teach", Requests: "learn" };
const SEARCH_DELAY_MS = 300;

function ExploreCard({ item, onOpen, onRequest }: { item: ExploreItem; onOpen: () => void; onRequest: () => void }) {
  const teaching = item.type === "teach";

  return (
    <motion.li animate={{ opacity: 1, y: 0 }} initial={{ opacity: 0, y: 6 }} transition={{ duration: 0.2 }}>
      <article className="flex h-full flex-col rounded-xl border border-(--line) bg-(--surface) shadow-(--shadow-sm) transition duration-200 ease-smooth hover:-translate-y-0.5 hover:border-(--line-strong) hover:shadow-(--shadow-md)">
        <button className="flex items-center gap-3 border-b border-(--line) p-3.5 text-left transition-colors duration-150 hover:bg-(--surface-2)" onClick={onOpen} type="button">
          <PersonAvatar person={item.person} />
          <span className="grid min-w-0 flex-1">
            <strong className="truncate text-sm font-bold">{item.person.name}</strong>
            <TrustLine person={item.person} />
          </span>
        </button>

        <div className="flex flex-1 flex-col p-3.5">
          <div className="flex items-start justify-between gap-2">
            <span className="grid min-w-0">
              <small className="flex items-center gap-1 text-xs font-semibold text-(--text-subtle)">
                {teaching ? <Sparkles size={12} /> : <GraduationCap size={12} />}
                {teaching ? "Can teach" : "Wants to learn"}
              </small>
              <strong className="truncate font-heading text-[17px] font-extrabold">{item.skill.name}</strong>
            </span>
            <Badge tone={teaching ? "primary" : "info"}>{teaching ? "Offer" : "Request"}</Badge>
          </div>

          <p className="mt-2 flex items-start gap-1.5 rounded-lg bg-(--surface-2) px-2.5 py-2 text-[12.5px]">
            <ArrowLeftRight className="mt-0.5 shrink-0 text-(--primary-text)" size={13} />
            <span className="min-w-0">
              <span className="text-(--text-subtle)">{teaching ? "Wants in return: " : "Can teach in return: "}</span>
              <strong className="font-semibold">{item.exchange.length ? item.exchange.map((skill) => skill.name).join(", ") : item.openToAny ? "Anything" : "Open to offers"}</strong>
              {item.exchange.length > 0 && item.openToAny && <span className="text-(--text-muted)">, or anything</span>}
            </span>
          </p>

          <p className="mt-2 line-clamp-2 min-h-10 text-[13px] leading-5 text-(--text-muted)">{item.description || (teaching ? "No description yet." : "No goal written yet.")}</p>

          <div className="mt-3 flex flex-wrap gap-1.5">
            <Badge>{labelFor(SKILL_LEVELS, item.skill.level)}</Badge>
            {teaching && item.years !== null && <Badge>{item.years} {item.years === 1 ? "year" : "years"}</Badge>}
            <Badge>{labelFor(SESSION_FORMATS, item.format)}</Badge>
            {item.skill.availability.slice(0, 2).map((slot) => <Badge key={slot}>{labelFor(SKILL_AVAILABILITY, slot)}</Badge>)}
          </div>

          <div className="mt-auto flex gap-2 pt-4">
            <Button className="flex-1" onClick={onOpen} size="sm" type="button" variant="outline">View profile</Button>
            <Button className="flex-1" onClick={onRequest} size="sm" type="button"><ArrowLeftRight size={14} /> Request swap</Button>
          </div>
        </div>
      </article>
    </motion.li>
  );
}

export function ExploreView({ initialPersonId }: { initialPersonId?: string }) {
  const [tab, setTab] = useState<Tab>("All");
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [level, setLevel] = useState("");
  const [availability, setAvailability] = useState("");
  const [extra, setExtra] = useState<ExploreItem[]>([]);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [personId, setPersonId] = useState<string | null>(initialPersonId ?? null);
  const [requestTarget, setRequestTarget] = useState<RequestTarget | null>(null);

  // Waits for a pause in typing before searching.
  useEffect(() => {
    const timer = window.setTimeout(() => setSearch(query.trim()), SEARCH_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [query]);

  const params = useMemo(() => {
    const values = new URLSearchParams({ type: TAB_TYPES[tab] });
    if (search) values.set("q", search);
    if (category) values.set("category", category);
    if (level) values.set("level", level);
    if (availability) values.set("availability", availability);
    return values.toString();
  }, [tab, search, category, level, availability]);

  const load = useCallback(async () => {
    const result = await appFetch<{ items: ExploreItem[]; hasMore: boolean }>(`/api/explore?${params}`);
    setExtra([]);
    setPage(0);
    setHasMore(result.hasMore);
    return result.items;
  }, [params]);

  const { data, error, loading } = useApiData(load, `/api/explore?${params}`);
  const loadCatalog = useCallback(() => appFetch<SkillCatalog>("/api/me/skills/catalog"), []);
  const { data: catalog } = useApiData(loadCatalog, "/api/me/skills/catalog");

  async function loadMore() {
    setLoadingMore(true);
    try {
      const result = await appFetch<{ items: ExploreItem[]; hasMore: boolean }>(`/api/explore?${params}&page=${page + 1}`);
      setExtra((current) => [...current, ...result.items]);
      setPage(page + 1);
      setHasMore(result.hasMore);
    } finally {
      setLoadingMore(false);
    }
  }

  const items = [...(data ?? []), ...extra];
  const filtered = Boolean(search || category || level || availability);

  return (
    <>
      <PageHeader description="Browse what other members can teach and want to learn." title="Explore" />

      <div className="mb-4 grid gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SegmentedTabs id="explore" label="What to show" onChange={setTab} tabs={TABS} value={tab} />
          <span className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-(--text-subtle)" size={15} />
            <Input aria-label="Search by skill" className="h-10 pl-9" onChange={(event) => setQuery(event.target.value)} placeholder="Search by skill" type="search" value={query} />
          </span>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Select ariaLabel="Category" onChange={setCategory} options={[{ value: "", label: "All categories" }, ...(catalog?.categories ?? []).map((item) => ({ value: item.name, label: item.name }))]} value={category} />
          <Select ariaLabel="Level" onChange={setLevel} options={[{ value: "", label: "Any level" }, ...SKILL_LEVELS]} value={level} />
          <Select ariaLabel="Availability" onChange={setAvailability} options={[{ value: "", label: "Any time" }, ...SKILL_AVAILABILITY]} value={availability} />
        </div>
      </div>

      {error && <ErrorNote message={error} />}
      {loading && !data && <Card><RowsSkeleton label="Loading" rows={6} /></Card>}

      {data && items.length === 0 && (
        <Card>
          <EmptyState
            icon={Compass}
            text={filtered ? "Try a different skill or clear the filters." : "When other members list skills, they'll appear here."}
            title={filtered ? "Nothing matches these filters" : "No listings yet"}
          />
        </Card>
      )}

      {items.length > 0 && (
        <>
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {items.map((item) => (
              <ExploreCard
                item={item}
                key={item.listingId}
                onOpen={() => setPersonId(item.person.id)}
                onRequest={() =>
                  setRequestTarget({
                    personId: item.person.id,
                    personName: item.person.name,
                    learnSkillId: item.type === "teach" ? item.skill.skillId : undefined,
                    teachSkillId: item.type === "learn" ? item.skill.skillId : undefined,
                  })
                }
              />
            ))}
          </ul>
          {hasMore && (
            <div className="mt-4 flex justify-center">
              <Button disabled={loadingMore} onClick={() => void loadMore()} type="button" variant="outline">{loadingMore ? "Loading..." : "Show more"}</Button>
            </div>
          )}
        </>
      )}

      <PersonDrawer
        onClose={() => setPersonId(null)}
        onRequest={(profile) => {
          setPersonId(null);
          setRequestTarget({ personId: profile.person.id, personName: profile.person.name });
        }}
        personId={personId}
      />
      <RequestModal onClose={() => setRequestTarget(null)} onSent={() => void refreshData()} target={requestTarget} />
    </>
  );
}
