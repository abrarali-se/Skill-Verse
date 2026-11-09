"use client";

import { ArrowLeftRight, Award, BarChart3, CalendarDays, Compass, Languages, Loader2, MessageSquare, Search, Video } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { Modal } from "@/components/app-ui/modal";
import { Card, EmptyState, ErrorNote, PageHeader, RowsSkeleton, SegmentedTabs } from "@/components/app-ui/primitives";
import { Select } from "@/components/app-ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { refreshData, useApiData } from "@/lib/api-client";
import { appFetch } from "@/lib/app-api";
import { labelFor, POST_LANGUAGES, SESSION_FORMATS, SESSION_LENGTHS, SKILL_AVAILABILITY, SKILL_LEVELS, type SkillCatalog } from "@/modules/peer-to-peer/lib/skills";
import { CardFrame, CardItem, ExchangeBox, Facts, LevelMeter, TypeTag } from "@/modules/peer-to-peer/components/cards/card-parts";
import type { ExploreItem } from "@/modules/peer-to-peer/lib/swaps";
import { PersonAvatar, TrustLine } from "@/modules/peer-to-peer/components/people/person-bits";
import { PersonDrawer } from "@/modules/peer-to-peer/components/people/person-drawer";
import { RequestModal, type RequestTarget } from "@/modules/peer-to-peer/components/swaps/request-modal";

const TABS = ["All", "Offers", "Requests"] as const;
type Tab = (typeof TABS)[number];
const TAB_TYPES: Record<Tab, string> = { All: "all", Offers: "teach", Requests: "learn" };
const SEARCH_DELAY_MS = 300;

interface FeedPage {
  items: ExploreItem[];
  nextCursor: string | null;
}

/** The facts every listing shows, in one place for the card and the overlay. */
function listingFacts(item: ExploreItem, all = false) {
  const slots = item.skill.availability.map((slot) => labelFor(SKILL_AVAILABILITY, slot));
  return [
    { icon: BarChart3, label: <LevelMeter level={item.skill.level} /> },
    ...(item.type === "teach" && item.years !== null ? [{ icon: Award, label: `${item.years} ${item.years === 1 ? "year" : "years"} of experience` }] : []),
    { icon: CalendarDays, label: slots.length ? (all ? slots.join(", ") : slots.slice(0, 2).join(", ") + (slots.length > 2 ? ` +${slots.length - 2}` : "")) : "Flexible" },
    { icon: item.format === "chat" ? MessageSquare : Video, label: `${labelFor(SESSION_FORMATS, item.format)} · ${labelFor(SESSION_LENGTHS, String(item.sessionMinutes))}` },
    { icon: Languages, label: item.languages.map((language) => labelFor(POST_LANGUAGES, language)).join(", ") },
  ];
}

function ExploreCard({ item, onDetails, onRequest }: { item: ExploreItem; onDetails: () => void; onRequest: () => void }) {
  const teaching = item.type === "teach";

  return (
    <CardItem>
      <CardFrame accent={item.type}>
        {/* The whole top of the card opens the quick details. */}
        <button aria-label={`Details of ${item.skill.name} by ${item.person.name}`} className="flex flex-1 flex-col gap-3 p-4 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--primary-solid)" onClick={onDetails} type="button">
          <span className="flex items-center gap-3">
            <PersonAvatar person={item.person} />
            <span className="grid min-w-0 flex-1">
              <strong className="truncate text-sm font-bold">{item.person.name}</strong>
              <TrustLine person={item.person} />
            </span>
          </span>

          <span className="min-w-0">
            <TypeTag type={item.type} />
            <span className="mt-1.5 block truncate font-heading text-[18px] leading-tight font-extrabold">{item.skill.name}</span>
          </span>

          {item.description && <span className="line-clamp-2 text-[13px] leading-5 text-(--text-muted)">{item.description}</span>}

          <ExchangeBox empty="Open to offers" label={teaching ? "Wants to learn in return" : "Can teach in return"} openToAny={item.openToAny} skills={item.exchange.map((skill) => skill.name)} />

          <Facts items={listingFacts(item)} />
        </button>

        <div className="flex gap-2 px-4 pb-4">
          <Button className="flex-1" onClick={onDetails} size="sm" type="button" variant="outline">Details</Button>
          <Button className="flex-1" onClick={onRequest} size="sm" type="button"><ArrowLeftRight size={14} /> Request swap</Button>
        </div>
      </CardFrame>
    </CardItem>
  );
}

/** A quick look at one listing, so you can decide before sending a request. */
function OfferDetails({ item, onProfile, onRequest }: { item: ExploreItem; onProfile: () => void; onRequest: () => void }) {
  const teaching = item.type === "teach";
  const first = item.person.name.split(" ")[0];

  return (
    <div className="grid gap-4">
      <div className="flex items-center gap-3">
        <PersonAvatar person={item.person} size="lg" />
        <span className="grid min-w-0 flex-1">
          <strong className="truncate text-base font-bold">{item.person.name}</strong>
          {item.person.headline && <small className="truncate text-[13px] text-(--text-muted)">{item.person.headline}</small>}
          <TrustLine person={item.person} />
        </span>
      </div>

      <div>
        <TypeTag type={item.type} />
        <h3 className="mt-1.5 font-heading text-2xl leading-tight font-extrabold">{item.skill.name}</h3>
        <p className="mt-0.5 text-[12.5px] text-(--text-subtle)">Posted {new Date(item.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "long" })}</p>
      </div>

      {item.description && <p className="text-sm leading-relaxed whitespace-pre-line wrap-anywhere text-(--text-muted)">{item.description}</p>}

      <ExchangeBox empty={`${first} is open to offers`} label={teaching ? `${first} wants to learn in return` : `${first} can teach in return`} openToAny={item.openToAny} skills={item.exchange.map((skill) => skill.name)} />

      <div className="rounded-xl border border-(--line) p-3">
        <Facts items={listingFacts(item, true)} />
      </div>

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button onClick={onProfile} type="button" variant="outline">View full profile</Button>
        <Button onClick={onRequest} type="button"><ArrowLeftRight size={16} /> Request a swap</Button>
      </div>
    </div>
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
  const [cursor, setCursor] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [moreError, setMoreError] = useState("");
  const [personId, setPersonId] = useState<string | null>(initialPersonId ?? null);
  const [details, setDetails] = useState<ExploreItem | null>(null);
  const [requestTarget, setRequestTarget] = useState<RequestTarget | null>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);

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
    const result = await appFetch<FeedPage>(`/api/explore?${params}`);
    setExtra([]);
    setCursor(result.nextCursor);
    setMoreError("");
    return result.items;
  }, [params]);

  const { data, error, loading } = useApiData(load, `/api/explore?${params}`);
  const loadCatalog = useCallback(() => appFetch<SkillCatalog>("/api/me/skills/catalog"), []);
  const { data: catalog } = useApiData(loadCatalog, "/api/me/skills/catalog");

  const loadMore = useCallback(async () => {
    if (!cursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const result = await appFetch<FeedPage>(`/api/explore?${params}&cursor=${encodeURIComponent(cursor)}`);
      // A listing can move between pages while you scroll, so each one shows once.
      setExtra((current) => {
        const seen = new Set([...(data ?? []), ...current].map((item) => item.listingId));
        return [...current, ...result.items.filter((item) => !seen.has(item.listingId))];
      });
      setCursor(result.nextCursor);
      setMoreError("");
    } catch (loadError) {
      setMoreError(loadError instanceof Error ? loadError.message : "Couldn't load more.");
    } finally {
      setLoadingMore(false);
    }
  }, [cursor, loadingMore, params, data]);

  // The next page loads by itself when the end of the list comes into view.
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || !cursor || moreError) return;
    const observer = new IntersectionObserver((entries) => entries[0]?.isIntersecting && void loadMore(), { rootMargin: "600px 0px" });
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [cursor, loadMore, moreError]);

  const items = [...(data ?? []), ...extra];
  const filtered = Boolean(search || category || level || availability);

  function requestFor(item: ExploreItem) {
    setDetails(null);
    setRequestTarget({
      personId: item.person.id,
      personName: item.person.name,
      learnSkillId: item.type === "teach" ? item.skill.skillId : undefined,
      teachSkillId: item.type === "learn" ? item.skill.skillId : undefined,
    });
  }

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
              <ExploreCard item={item} key={item.listingId} onDetails={() => setDetails(item)} onRequest={() => requestFor(item)} />
            ))}
          </ul>
          <div className="mt-4 flex min-h-10 justify-center" ref={sentinelRef}>
            {loadingMore && <span className="inline-flex items-center gap-2 text-[13px] text-(--text-muted)"><Loader2 className="animate-spin" size={15} /> Loading more</span>}
            {moreError && <Button onClick={() => { setMoreError(""); void loadMore(); }} size="sm" type="button" variant="outline">Try again</Button>}
            {!cursor && !loadingMore && items.length > 12 && <span className="text-[12.5px] text-(--text-subtle)">You&apos;ve reached the end.</span>}
          </div>
        </>
      )}

      <Modal onClose={() => setDetails(null)} open={Boolean(details)} title={details ? `${details.type === "teach" ? "Offer" : "Request"}: ${details.skill.name}` : ""}>
        {details && (
          <OfferDetails
            item={details}
            onProfile={() => {
              setPersonId(details.person.id);
              setDetails(null);
            }}
            onRequest={() => requestFor(details)}
          />
        )}
      </Modal>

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
