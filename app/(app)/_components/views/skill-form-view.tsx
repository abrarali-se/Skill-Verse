"use client";

import { ArrowLeft, ArrowLeftRight, Check, GraduationCap, Lightbulb, Plus, Search, Sparkles, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";

import { Badge, Card, ErrorNote, PageHeader, RowsSkeleton } from "@/components/app-ui/primitives";
import { Select } from "@/components/app-ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { useApiData } from "@/lib/api-client";
import { appFetch } from "@/lib/app-api";
import {
  labelFor,
  listingStrength,
  MAX_DESCRIPTION_LENGTH,
  MAX_EXCHANGE_SKILLS,
  POST_LANGUAGES,
  SESSION_FORMATS,
  SESSION_LENGTHS,
  SKILL_AVAILABILITY,
  SKILL_LEVELS,
  type PostLanguage,
  type SkillAvailability,
  type SkillCatalog,
  type SkillDetails,
  type SkillListing,
  type SkillType,
} from "@/lib/skills";
import { cn } from "@/lib/utils";

interface PickedSkill {
  id?: string;
  name: string;
  category?: string;
}

const SUGGESTED_COUNT = 8;

function Step({ number, title, hint, children }: { number?: number; title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="grid gap-3 border-t border-(--line) p-5 first:border-t-0">
      <div className="flex items-start gap-3">
        {number && <span className="grid size-6 shrink-0 place-items-center rounded-full bg-(--primary-soft) text-xs font-bold text-(--on-primary-soft)">{number}</span>}
        <div className="min-w-0">
          <h2 className="text-sm font-bold">{title}</h2>
          {hint && <p className="mt-0.5 text-[13px] text-(--text-muted)">{hint}</p>}
        </div>
      </div>
      <div className={cn(number && "sm:pl-9")}>{children}</div>
    </section>
  );
}

function TypePicker({ value, onChange }: { value: SkillType; onChange: (value: SkillType) => void }) {
  const options = [
    { value: "teach" as const, title: "Offer", text: "I can teach a skill, and want something in return", icon: Sparkles },
    { value: "learn" as const, title: "Request", text: "I want to learn a skill, and can teach something back", icon: GraduationCap },
  ];

  return (
    <div className="grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label="Post type">
      {options.map(({ value: option, title, text, icon: Icon }) => (
        <button
          aria-checked={value === option}
          className={cn(
            "flex items-start gap-3 rounded-lg border p-3 text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-(--primary-solid)",
            value === option ? "border-(--primary-solid) bg-(--primary-soft)" : "border-(--line-strong) hover:bg-(--surface-2)",
          )}
          key={option}
          onClick={() => onChange(option)}
          role="radio"
          type="button"
        >
          <Icon className={cn("mt-0.5 shrink-0", value === option ? "text-(--on-primary-soft)" : "text-(--text-muted)")} size={18} />
          <span className="grid">
            <strong className="text-sm font-bold">{title}</strong>
            <small className="text-[12.5px] text-(--text-muted)">{text}</small>
          </span>
        </button>
      ))}
    </div>
  );
}

function SkillPicker({ catalog, picked, onPick, categoryId, onCategory }: { catalog: SkillCatalog; picked: PickedSkill | null; onPick: (skill: PickedSkill | null) => void; categoryId: string; onCategory: (id: string) => void }) {
  const [query, setQuery] = useState("");
  const search = query.trim().toLowerCase();

  const results = useMemo(
    () => (search ? catalog.skills.filter((skill) => `${skill.name} ${skill.category}`.toLowerCase().includes(search)).slice(0, 8) : catalog.skills.slice(0, SUGGESTED_COUNT)),
    [catalog, search],
  );
  const exact = catalog.skills.some((skill) => skill.name.toLowerCase() === search);

  if (picked) {
    return (
      <div className="grid gap-3">
        <div className="flex items-center justify-between gap-3 rounded-lg border border-(--primary-solid) bg-(--primary-soft) px-3 py-2.5">
          <span className="grid min-w-0">
            <strong className="truncate text-sm font-bold">{picked.name}</strong>
            <small className="text-[12.5px] text-(--text-muted)">{picked.category ?? "New skill"}</small>
          </span>
          <Button aria-label="Choose a different skill" onClick={() => onPick(null)} size="icon-sm" type="button" variant="ghost">
            <X size={15} />
          </Button>
        </div>
        {!picked.id && (
          <Select label="Which category fits best?" onChange={onCategory} options={[{ value: "", label: "Choose a category" }, ...catalog.categories.map((category) => ({ value: category.id, label: category.name }))]} value={categoryId} />
        )}
      </div>
    );
  }

  return (
    <div className="grid gap-2.5">
      <span className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-(--text-subtle)" size={15} />
        <Input aria-label="Search for a skill" autoFocus className="pl-9" maxLength={50} onChange={(event) => setQuery(event.target.value)} placeholder="Search, for example Python or Public Speaking" value={query} />
      </span>
      {!search && <p className="text-xs font-semibold text-(--text-subtle)">Popular</p>}
      <div className="flex flex-wrap gap-1.5">
        {results.map((skill) => (
          <button
            className="rounded-md border border-(--line-strong) px-2.5 py-1.5 text-[13px] font-medium transition-colors duration-150 hover:border-(--primary-solid) hover:bg-(--primary-soft) hover:text-(--on-primary-soft)"
            key={skill.id}
            onClick={() => onPick({ id: skill.id, name: skill.name, category: skill.category })}
            type="button"
          >
            {skill.name}
          </button>
        ))}
        {search.length >= 2 && !exact && (
          <button className="inline-flex items-center gap-1 rounded-md border border-dashed border-(--line-strong) px-2.5 py-1.5 text-[13px] font-semibold text-(--primary-text) transition-colors duration-150 hover:border-(--primary-solid)" onClick={() => onPick({ name: query.trim() })} type="button">
            <Plus size={13} /> Add &ldquo;{query.trim()}&rdquo;
          </button>
        )}
      </div>
    </div>
  );
}

/** Picks several catalog skills for the exchange, with quick picks from the user's own posts. */
function ExchangePicker({ catalog, selected, onChange, exclude, suggestions }: { catalog: SkillCatalog; selected: string[]; onChange: (ids: string[]) => void; exclude?: string; suggestions: string[] }) {
  const [query, setQuery] = useState("");
  const search = query.trim().toLowerCase();
  const byId = useMemo(() => new Map(catalog.skills.map((skill) => [skill.id, skill])), [catalog]);
  const full = selected.length >= MAX_EXCHANGE_SKILLS;

  const results = useMemo(() => {
    const pool = search
      ? catalog.skills.filter((skill) => `${skill.name} ${skill.category}`.toLowerCase().includes(search))
      : suggestions.flatMap((id) => byId.get(id) ?? []);
    return pool.filter((skill) => skill.id !== exclude && !selected.includes(skill.id)).slice(0, 8);
  }, [catalog, search, suggestions, byId, exclude, selected]);

  const toggle = (id: string) => onChange(selected.includes(id) ? selected.filter((item) => item !== id) : [...selected, id]);

  return (
    <div className="grid gap-2.5">
      {selected.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {selected.map((id) => (
            <li key={id}>
              <button className="inline-flex items-center gap-1 rounded-md border border-(--primary-solid) bg-(--primary-soft) px-2.5 py-1.5 text-[13px] font-semibold text-(--on-primary-soft)" onClick={() => toggle(id)} title="Remove" type="button">
                {byId.get(id)?.name ?? "Skill"} <X size={13} />
              </button>
            </li>
          ))}
        </ul>
      )}

      <span className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-(--text-subtle)" size={15} />
        <Input aria-label="Search skills for the exchange" className="pl-9" disabled={full} maxLength={50} onChange={(event) => setQuery(event.target.value)} placeholder={full ? `Up to ${MAX_EXCHANGE_SKILLS} skills` : "Search skills"} value={query} />
      </span>

      {!search && results.length > 0 && <p className="text-xs font-semibold text-(--text-subtle)">From your other posts</p>}
      {results.length > 0 && !full && (
        <div className="flex flex-wrap gap-1.5">
          {results.map((skill) => (
            <button className="inline-flex items-center gap-1 rounded-md border border-(--line-strong) px-2.5 py-1.5 text-[13px] font-medium transition-colors duration-150 hover:border-(--primary-solid) hover:bg-(--primary-soft)" key={skill.id} onClick={() => { toggle(skill.id); setQuery(""); }} type="button">
              <Plus size={12} /> {skill.name}
            </button>
          ))}
        </div>
      )}
      {search && results.length === 0 && <p className="text-[13px] text-(--text-muted)">No catalog skill matches. Add it as its own post first, then pick it here.</p>}
    </div>
  );
}

function ChoiceChips<T extends string>({ options, selected, onToggle, label }: { options: readonly { value: T; label: string }[]; selected: readonly T[]; onToggle: (value: T) => void; label: string }) {
  return (
    <div aria-label={label} className="flex flex-wrap gap-1.5" role="group">
      {options.map((option) => {
        const active = selected.includes(option.value);

        return (
          <button
            aria-pressed={active}
            className={cn(
              "inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-[13px] font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-(--primary-solid)",
              active ? "border-(--primary-solid) bg-(--primary-soft) text-(--on-primary-soft)" : "border-(--line-strong) hover:bg-(--surface-2)",
            )}
            key={option.value}
            onClick={() => onToggle(option.value)}
            type="button"
          >
            {active && <Check size={13} strokeWidth={3} />}
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

function Preview({ type, skillName, category, details, exchangeNames }: { type: SkillType; skillName: string; category?: string; details: SkillDetails; exchangeNames: string[] }) {
  const teaching = type === "teach";
  const { score, tips } = listingStrength(type, details);

  return (
    <div className="grid gap-3 lg:sticky lg:top-22">
      <Card className="p-4">
        <p className="mb-3 text-xs font-semibold text-(--text-subtle)">How it appears in Explore</p>
        <div className="flex items-start justify-between gap-2">
          <span className="grid min-w-0">
            <small className="flex items-center gap-1 text-xs font-semibold text-(--text-subtle)">
              {teaching ? <Sparkles size={12} /> : <GraduationCap size={12} />} {teaching ? "Can teach" : "Wants to learn"}
            </small>
            <strong className="truncate font-heading text-[17px] font-extrabold">{skillName || "Your skill"}</strong>
            <small className="text-[12.5px] text-(--text-muted)">{category ?? "Category"}</small>
          </span>
          <Badge tone={teaching ? "primary" : "info"}>{teaching ? "Offer" : "Request"}</Badge>
        </div>

        <div className="mt-3 rounded-lg bg-(--surface-2) p-2.5">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-(--text-subtle)"><ArrowLeftRight size={12} /> {teaching ? "Wants in return" : "Can teach in return"}</p>
          <p className="mt-1 text-[13px] font-semibold">
            {exchangeNames.length ? exchangeNames.join(", ") : details.openToAny ? "Open to anything" : <span className="font-normal text-(--text-subtle)">Not set yet</span>}
            {exchangeNames.length > 0 && details.openToAny && <span className="font-normal text-(--text-muted)">, or anything else</span>}
          </p>
        </div>

        <p className="mt-3 text-[13.5px] leading-5 wrap-anywhere text-(--text-muted)">{details.description.trim() || (teaching ? "Your description will appear here." : "Your learning goal will appear here.")}</p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          <Badge>{labelFor(SKILL_LEVELS, details.level)}</Badge>
          <Badge>{labelFor(SESSION_LENGTHS, String(details.sessionMinutes))}</Badge>
          <Badge>{labelFor(SESSION_FORMATS, details.format)}</Badge>
          {details.languages.map((language) => <Badge key={language}>{labelFor(POST_LANGUAGES, language)}</Badge>)}
        </div>
      </Card>

      <Card className="p-4">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-sm font-bold">Post strength</h2>
          <span className="font-heading text-lg font-extrabold tabular-nums">{score}%</span>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-(--surface-3)">
          <span className="block h-full rounded-full bg-(--primary-solid) transition-[width] duration-500 ease-smooth" style={{ width: `${score}%` }} />
        </div>
        {tips.length > 0 ? (
          <ul className="mt-3 grid gap-2">
            {tips.map((tip) => <li className="flex items-start gap-2 text-[13px] text-(--text-muted)" key={tip}><Lightbulb className="mt-0.5 shrink-0 text-(--text-subtle)" size={14} /> {tip}</li>)}
          </ul>
        ) : (
          <p className="mt-3 flex items-center gap-2 text-[13px] text-(--text-muted)"><Check className="text-(--primary-text)" size={14} strokeWidth={3} /> Ready for matching.</p>
        )}
      </Card>
    </div>
  );
}

interface FormProps {
  listing?: SkillListing;
  initialType: SkillType;
  initialSkillId?: string;
  catalog: SkillCatalog | null;
  mine: SkillListing[];
}

function SkillForm({ listing, initialType, initialSkillId, catalog, mine }: FormProps) {
  const router = useRouter();
  const editing = Boolean(listing);
  const [type, setType] = useState<SkillType>(listing?.type ?? initialType);
  const [picked, setPicked] = useState<PickedSkill | null>(() => {
    const skill = catalog?.skills.find((item) => item.id === initialSkillId);
    return skill ? { id: skill.id, name: skill.name, category: skill.category } : null;
  });
  const [categoryId, setCategoryId] = useState("");
  const [details, setDetails] = useState<SkillDetails>({
    level: listing?.level ?? "intermediate",
    years: listing?.years ?? null,
    description: listing?.description ?? "",
    availability: listing?.availability ?? [],
    format: listing?.format ?? "either",
    visibility: listing?.visibility ?? "public",
    exchangeSkillIds: listing?.exchangeSkillIds ?? [],
    openToAny: listing?.openToAny ?? false,
    languages: listing?.languages ?? ["english"],
    sessionMinutes: listing?.sessionMinutes ?? 60,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const update = <K extends keyof SkillDetails>(key: K, value: SkillDetails[K]) => setDetails((current) => ({ ...current, [key]: value }));
  const toggleIn = <T,>(list: T[], value: T) => (list.includes(value) ? list.filter((item) => item !== value) : [...list, value]);

  const teaching = type === "teach";
  const mainSkillId = listing?.skillId ?? picked?.id;
  const skillMissing = !editing && (!picked || (!picked.id && !categoryId));
  // Quick picks: an offer wants things you're trying to learn, a request offers things you teach.
  const suggestions = mine.filter((item) => item.type === (teaching ? "learn" : "teach")).map((item) => item.skillId);
  const exchangeNames = details.exchangeSkillIds.map((id) => catalog?.skills.find((skill) => skill.id === id)?.name ?? listing?.exchange.find((item) => item.skillId === id)?.name ?? "Skill");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (skillMissing) {
      setError(picked ? "Choose a category for your new skill." : "Choose a skill first.");
      return;
    }

    setSaving(true);
    setError("");
    const body = { ...details, openToAny: teaching && details.openToAny };

    try {
      if (listing) {
        await appFetch(`/api/me/skills/${listing.id}`, { method: "PATCH", body });
        toast.success(`${listing.skillName} was updated.`);
        router.push(`/skills/${listing.id}`);
      } else {
        const { id } = await appFetch<{ id: string }>("/api/me/skills", {
          method: "POST",
          body: { ...body, type, ...(picked?.id ? { skillId: picked.id } : { customName: picked?.name, categoryId }) },
        });
        toast.success(`Your ${teaching ? "offer" : "request"} for ${picked?.name} is live.`);
        router.push(`/skills/${id}`);
      }
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Your post couldn't be saved. Please try again.");
      setSaving(false);
    }
  }

  let step = 0;
  const next = () => ++step;

  return (
    <form className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]" onSubmit={handleSubmit}>
      <Card className="min-w-0">
        {!editing && (
          <>
            <Step hint="Both kinds of post are matched with each other." number={next()} title="What are you posting?">
              <TypePicker onChange={setType} value={type} />
            </Step>
            <Step hint="Pick one from the list, or add your own." number={next()} title={teaching ? "Which skill can you teach?" : "Which skill do you want to learn?"}>
              {catalog ? <SkillPicker catalog={catalog} categoryId={categoryId} onCategory={setCategoryId} onPick={setPicked} picked={picked} /> : <RowsSkeleton label="Loading skills" rows={2} />}
            </Step>
          </>
        )}

        <Step number={next()} title={teaching ? "How experienced are you?" : "What's your current level?"}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Select label="Level" onChange={(value) => update("level", value as SkillDetails["level"])} options={SKILL_LEVELS} value={details.level} />
            {teaching && (
              <label className="grid gap-1 text-[12.5px] font-semibold text-(--text-muted)">
                Years of experience
                <Input className="h-10 font-normal" inputMode="numeric" max={50} min={0} onChange={(event) => update("years", event.target.value === "" ? null : Math.min(50, Math.max(0, Math.trunc(Number(event.target.value)))))} placeholder="Optional" type="number" value={details.years ?? ""} />
              </label>
            )}
          </div>
        </Step>

        <Step
          hint={teaching ? "Matching looks for people who teach these. You can choose up to 8." : "Matching looks for people who want these. You can choose up to 8."}
          number={next()}
          title={teaching ? "What would you like to learn in return?" : "What can you teach in return?"}
        >
          {catalog ? (
            <div className="grid gap-3">
              <ExchangePicker catalog={catalog} exclude={mainSkillId} onChange={(ids) => update("exchangeSkillIds", ids)} selected={details.exchangeSkillIds} suggestions={suggestions} />
              {teaching && (
                <label className="flex cursor-pointer items-center justify-between gap-4 rounded-lg bg-(--surface-2) px-3 py-2.5">
                  <span className="grid">
                    <strong className="text-[13.5px] font-semibold">Open to learning anything</strong>
                    <small className="text-[12.5px] text-(--text-muted)">You&apos;ll also match people who teach skills not on your list.</small>
                  </span>
                  <Switch checked={details.openToAny} onCheckedChange={(checked) => update("openToAny", checked)} />
                </label>
              )}
            </div>
          ) : (
            <RowsSkeleton label="Loading skills" rows={2} />
          )}
        </Step>

        <Step number={next()} title={teaching ? "What will you cover?" : "What's your goal?"}>
          <textarea
            aria-label={teaching ? "Description" : "Learning goal"}
            className="w-full resize-y rounded-lg border border-(--line-strong) bg-(--surface) px-3 py-2.5 text-sm transition duration-150 outline-none placeholder:text-(--text-subtle) focus-visible:border-(--primary-solid) focus-visible:ring-4 focus-visible:ring-(--glow)"
            maxLength={MAX_DESCRIPTION_LENGTH}
            onChange={(event) => update("description", event.target.value)}
            placeholder={teaching ? "For example: basics, functions and a small project we build together." : "For example: I want to build my first REST API."}
            rows={4}
            value={details.description}
          />
          <p className="mt-1 text-right text-xs text-(--text-subtle) tabular-nums">{details.description.length}/{MAX_DESCRIPTION_LENGTH}</p>
        </Step>

        <Step number={next()} title="How do you want to meet?">
          <div className="grid gap-4">
            <div className="grid gap-1.5">
              <p className="text-[12.5px] font-semibold text-(--text-muted)">When you&apos;re free</p>
              <ChoiceChips label="Availability" onToggle={(value: SkillAvailability) => update("availability", toggleIn(details.availability, value))} options={SKILL_AVAILABILITY} selected={details.availability} />
            </div>
            <div className="grid gap-1.5">
              <p className="text-[12.5px] font-semibold text-(--text-muted)">Format</p>
              <ChoiceChips label="Session format" onToggle={(value) => update("format", value)} options={SESSION_FORMATS} selected={[details.format]} />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Select label="Session length" onChange={(value) => update("sessionMinutes", Number(value))} options={SESSION_LENGTHS} value={String(details.sessionMinutes)} />
              <div className="grid gap-1.5">
                <p className="text-[12.5px] font-semibold text-(--text-muted)">Languages</p>
                <ChoiceChips
                  label="Languages"
                  onToggle={(value: PostLanguage) => {
                    const nextLanguages = toggleIn(details.languages, value);
                    if (nextLanguages.length) update("languages", nextLanguages);
                  }}
                  options={POST_LANGUAGES}
                  selected={details.languages}
                />
              </div>
            </div>
          </div>
        </Step>

        <Step title="Visibility">
          <label className="flex cursor-pointer items-center justify-between gap-4">
            <span className="grid">
              <strong className="text-sm font-semibold">Post it now</strong>
              <small className="text-[13px] text-(--text-muted)">Turn this off to save it as paused. Paused posts aren&apos;t matched.</small>
            </span>
            <Switch checked={details.visibility === "public"} onCheckedChange={(checked) => update("visibility", checked ? "public" : "hidden")} />
          </label>
        </Step>

        {error && <ErrorNote message={error} />}

        <footer className="flex justify-end gap-2 border-t border-(--line) p-4">
          <Button asChild variant="outline">
            <Link href={listing ? `/skills/${listing.id}` : "/skills"}>Cancel</Link>
          </Button>
          <Button disabled={saving} type="submit">
            {saving && <Spinner />}
            {editing ? "Save changes" : teaching ? "Publish offer" : "Publish request"}
          </Button>
        </footer>
      </Card>

      <Preview category={listing?.category ?? picked?.category} details={details} exchangeNames={exchangeNames} skillName={listing?.skillName ?? picked?.name ?? ""} type={type} />
    </form>
  );
}

function useFormData() {
  const loadCatalog = useCallback(() => appFetch<SkillCatalog>("/api/me/skills/catalog"), []);
  const loadMine = useCallback(() => appFetch<SkillListing[]>("/api/me/skills"), []);
  const catalog = useApiData(loadCatalog);
  const mine = useApiData(loadMine);
  return { catalog: catalog.data, mine: mine.data ?? [], error: catalog.error || mine.error, ready: Boolean(catalog.data && mine.data) };
}

export function NewSkillView({ initialType, initialSkillId }: { initialType: SkillType; initialSkillId?: string }) {
  const { catalog, mine, error, ready } = useFormData();

  return (
    <>
      <Link className="mb-4 inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-(--text-muted) transition-colors duration-150 hover:text-(--text)" href="/skills">
        <ArrowLeft size={15} /> My skills
      </Link>
      <PageHeader description="A swap is two-way: say what you give, and what you'd like back." title="Create a swap post" />
      {error && <ErrorNote message={error} />}
      {ready ? <SkillForm catalog={catalog} initialSkillId={initialSkillId} initialType={initialType} mine={mine} /> : <Card><RowsSkeleton label="Loading" rows={6} /></Card>}
    </>
  );
}

export function EditSkillView({ id }: { id: string }) {
  const load = useCallback(() => appFetch<SkillListing>(`/api/me/skills/${id}`), [id]);
  const { data, error, loading } = useApiData(load);
  const form = useFormData();

  return (
    <>
      <Link className="mb-4 inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-(--text-muted) transition-colors duration-150 hover:text-(--text)" href={`/skills/${id}`}>
        <ArrowLeft size={15} /> Back to post
      </Link>
      <PageHeader description={data ? `${data.type === "teach" ? "Offer" : "Request"}: ${data.skillName}` : "Update this post."} title="Edit post" />
      {(error || form.error) && <ErrorNote message={error || form.error} />}
      {(loading && !data) || !form.ready ? <Card><RowsSkeleton label="Loading" rows={6} /></Card> : null}
      {data && form.ready && <SkillForm catalog={form.catalog} initialType={data.type} key={data.id} listing={data} mine={form.mine} />}
    </>
  );
}
