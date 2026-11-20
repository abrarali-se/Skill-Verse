"use client";

import { type LucideProps, ArrowLeftRight, Award, BarChart3, CalendarDays, Compass, Languages, Loader2, MessageSquare, Search, ShieldCheck, SlidersHorizontal, Star, Video } from "lucide-react";
import { createElement, useCallback, useEffect, useMemo, useRef, useState } from "react";

import { Modal } from "@/components/app-ui/modal";
import { Card, EmptyState, ErrorNote, PageHeader, RowsSkeleton, SegmentedTabs } from "@/components/app-ui/primitives";
import { Select } from "@/components/app-ui/select";
import { BottomSheet, ChipGroup } from "@/components/app-ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { refreshData, useApiData } from "@/lib/api-client";
import { appFetch } from "@/lib/app-api";
import { cn } from "@/lib/utils";
import { labelFor, POST_LANGUAGES, SESSION_FORMATS, SESSION_LENGTHS, SKILL_AVAILABILITY, SKILL_LEVELS, type SkillCatalog } from "@/modules/peer-to-peer/lib/skills";
import { CardItem, ExchangeBox, Facts, LevelMeter, TypeTag } from "@/modules/peer-to-peer/components/cards/card-parts";
import type { ExploreItem } from "@/modules/peer-to-peer/lib/swaps";
import { categoryIcon } from "@/modules/peer-to-peer/lib/category-visual";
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

/** The icon for a skill category, chosen by the words in its name. */
function CategoryIcon({ category, ...props }: { category: string } & LucideProps) {
  return createElement(categoryIcon(category), props);
}

/**
 * One listing as a shop-style tile: a picture-like cover on top, the key facts underneath,
 * and what they want in return standing out the way a price does. Tap it for the details.
 */
function ExploreTile({ item, onDetails, onRequest }: { item: ExploreItem; onDetails: () => void; onRequest: () => void }) {
  const teaching = item.type === "teach";
  const exchange = item.exchange.map((skill) => skill.name);
  const { person } = item;

  return (
    <CardItem>
      <article className="group/tile relative flex h-full flex-col overflow-hidden rounded-2xl border border-(--line) bg-(--surface) shadow-(--shadow-sm) transition duration-300 ease-smooth hover:-translate-y-0.5 hover:shadow-(--shadow-md) active:scale-[0.985]">
        <button aria-label={`Details of ${item.skill.name} by ${person.name}`} className="flex flex-1 flex-col text-left outline-none focus-visible:ring-2 focus-visible:ring-(--primary-solid) focus-visible:ring-inset" onClick={onDetails} type="button">
          {/* Cover, like a small poster: the subject's icon, what they do, and the skill's name. */}
          <span className={cn("relative flex h-[5.75rem] flex-col justify-between overflow-hidden p-2 sm:h-auto sm:aspect-[16/10] sm:p-3", teaching ? "bg-(--primary-soft) text-(--on-primary-soft)" : "bg-(--info-soft) text-(--info)")}>
            <span aria-hidden className="absolute inset-0 bg-[radial-gradient(currentColor_1px,transparent_1px)] bg-size-[14px_14px] opacity-15" />
            <CategoryIcon aria-hidden category={item.skill.category} className="absolute -right-3 -bottom-4 size-20 -rotate-12 opacity-15 transition-transform duration-500 ease-smooth group-hover/tile:-translate-y-1 group-hover/tile:-rotate-6 sm:size-28" strokeWidth={1.5} />
            <span className="relative flex items-start justify-between gap-2">
              <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-(--surface)/85 shadow-(--shadow-sm) backdrop-blur-sm sm:size-10 sm:rounded-xl"><CategoryIcon category={item.skill.category} className="size-3.5 sm:size-[18px]" /></span>
              <span className="grid size-6 place-items-center rounded-full bg-(--surface)/85 text-(--text) backdrop-blur-sm" title={labelFor(SESSION_FORMATS, item.format)}>
                {item.format === "chat" ? <MessageSquare size={12} /> : <Video size={12} />}
              </span>
            </span>
            <span className="relative grid gap-1">
              <span className="w-fit rounded-full bg-(--surface)/85 px-1.5 py-px text-[9.5px] sm:px-2 sm:py-0.5 sm:text-[10px] font-bold tracking-wide text-(--text) uppercase backdrop-blur-sm">{teaching ? "Teaches" : "Wants to learn"}</span>
              <strong className="line-clamp-1 font-heading text-[14.5px] leading-tight font-extrabold text-(--text) sm:line-clamp-2 sm:text-[17px]">{item.skill.name}</strong>
            </span>
          </span>

          <span className="flex flex-1 flex-col gap-1 px-2.5 pt-2 pb-1.5 sm:p-3">
            <span className="flex min-w-0 items-center gap-2">
              <PersonAvatar person={person} size="sm" />
              <span className="grid min-w-0">
                <span className="truncate text-[13px] font-semibold">{person.name}</span>
                <span className="truncate text-[11px] text-(--text-subtle)">{item.skill.category}</span>
              </span>
            </span>
            <span className="flex items-center gap-2 text-[11.5px] text-(--text-muted)">
              {person.sessions > 0 ? (
                <span className="inline-flex items-center gap-0.5"><Star className="fill-current text-(--warning)" size={11} /> <strong className="text-(--text)">{person.rating.toFixed(1)}</strong> ({person.sessions})</span>
              ) : (
                <span className="rounded bg-(--surface-2) px-1 font-semibold">New</span>
              )}
              <span className="inline-flex items-center gap-0.5" title="Trust Score"><ShieldCheck size={11} /> {person.trust}</span>
            </span>
            <span className="mt-auto pt-1 text-[12px] sm:pt-1.5 sm:text-[13px]"><LevelMeter level={item.skill.level} /></span>
          </span>
        </button>

        {/* What they want back is the "price" of the swap, so it stands out at the bottom. */}
        <div className="flex items-center gap-2 border-t border-(--line) py-1.5 pr-1.5 pl-2.5 sm:py-2 sm:pr-2 sm:pl-3">
          <span className="grid min-w-0 flex-1">
            <small className="text-[10.5px] text-(--text-subtle)">{teaching ? "In return" : "Offers"}</small>
            <span className="truncate text-[12.5px] font-bold text-(--primary-text)">{exchange.length ? exchange.join(", ") : "Open to offers"}</span>
          </span>
          <Button aria-label={`Request a swap with ${person.name}`} className="size-8 shrink-0 rounded-full" onClick={onRequest} size="icon" title="Request swap" type="button">
            <ArrowLeftRight size={14} />
          </Button>
        </div>
      </article>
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
  const [filtersOpen, setFiltersOpen] = useState(false);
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

  // The key differs from the API url because this page stores only the list, not the whole reply.
  const { data, error, loading } = useApiData(load, `explore-feed?${params}`);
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
  const filterCount = [category, level, availability].filter(Boolean).length;
  const filtered = Boolean(search || filterCount);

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
        <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3">
          <span className="relative min-w-0 flex-1 sm:order-2 sm:w-72 sm:flex-none">
            <Search className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-(--text-subtle)" size={15} />
            <Input aria-label="Search by skill" className="h-10 pl-9 max-sm:rounded-full" onChange={(event) => setQuery(event.target.value)} placeholder="Search by skill" type="search" value={query} />
          </span>
          {/* Phones keep the filters in a sheet, so the listings start near the top of the screen. */}
          <Button aria-label={filterCount ? `Filters, ${filterCount} on` : "Filters"} className="relative size-10 shrink-0 rounded-full sm:hidden" onClick={() => setFiltersOpen(true)} size="icon" type="button" variant="outline">
            <SlidersHorizontal size={17} />
            {filterCount > 0 && <span className="absolute -top-1 -right-1 grid size-4.5 place-items-center rounded-full bg-(--primary-solid) text-[10.5px] font-bold text-(--on-primary)">{filterCount}</span>}
          </Button>
          <div className="w-full sm:order-1 sm:w-auto max-sm:[&_[role=tablist]]:flex max-sm:[&_button]:flex-1">
            <SegmentedTabs id="explore" label="What to show" onChange={setTab} tabs={TABS} value={tab} />
          </div>
        </div>
        <div className="hidden grid-cols-3 gap-3 sm:grid">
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
          <ul className="grid grid-cols-2 gap-2.5 sm:gap-3 md:grid-cols-3 xl:grid-cols-4">
            {items.map((item) => (
              <ExploreTile item={item} key={item.listingId} onDetails={() => setDetails(item)} onRequest={() => requestFor(item)} />
            ))}
          </ul>
          <div className="mt-4 flex min-h-10 justify-center" ref={sentinelRef}>
            {loadingMore && <span className="inline-flex items-center gap-2 text-[13px] text-(--text-muted)"><Loader2 className="animate-spin" size={15} /> Loading more</span>}
            {moreError && <Button onClick={() => { setMoreError(""); void loadMore(); }} size="sm" type="button" variant="outline">Try again</Button>}
            {!cursor && !loadingMore && items.length > 12 && <span className="text-[12.5px] text-(--text-subtle)">You&apos;ve reached the end.</span>}
          </div>
        </>
      )}

      <BottomSheet
        footer={
          <div className="flex gap-2">
            <Button className="flex-1" disabled={!filterCount} onClick={() => { setCategory(""); setLevel(""); setAvailability(""); }} type="button" variant="outline">Clear</Button>
            <Button className="flex-1" onClick={() => setFiltersOpen(false)} type="button">Show results</Button>
          </div>
        }
        onClose={() => setFiltersOpen(false)}
        open={filtersOpen}
        title="Filters"
      >
        <div className="grid gap-5">
          <ChipGroup label="Level" onChange={setLevel} options={SKILL_LEVELS} value={level} />
          <ChipGroup label="When" onChange={setAvailability} options={SKILL_AVAILABILITY} value={availability} />
          <ChipGroup label="Category" onChange={setCategory} options={(catalog?.categories ?? []).map((item) => ({ value: item.name, label: item.name }))} value={category} />
        </div>
      </BottomSheet>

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
