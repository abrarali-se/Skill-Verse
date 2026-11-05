"use client";

import { ArrowLeft, Check, GraduationCap, Lightbulb, Plus, Search, Sparkles, X } from "lucide-react";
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
  SESSION_FORMATS,
  SKILL_AVAILABILITY,
  SKILL_LEVELS,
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

function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="grid gap-3 border-t border-(--line) p-5 first:border-t-0">
      <div>
        <h2 className="text-sm font-bold">{title}</h2>
        {hint && <p className="mt-0.5 text-[13px] text-(--text-muted)">{hint}</p>}
      </div>
      {children}
    </section>
  );
}

function TypePicker({ value, onChange }: { value: SkillType; onChange: (value: SkillType) => void }) {
  const options = [
    { value: "teach" as const, title: "I can teach this", text: "Offer it in a swap", icon: Sparkles },
    { value: "learn" as const, title: "I want to learn this", text: "Find someone who knows it", icon: GraduationCap },
  ];

  return (
    <div className="grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label="Listing type">
      {options.map(({ value: option, title, text, icon: Icon }) => (
        <button
          aria-checked={value === option}
          className={cn(
            "flex items-center gap-3 rounded-lg border p-3 text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-(--primary-solid)",
            value === option ? "border-(--primary-solid) bg-(--primary-soft)" : "border-(--line-strong) hover:bg-(--surface-2)",
          )}
          key={option}
          onClick={() => onChange(option)}
          role="radio"
          type="button"
        >
          <Icon className={value === option ? "text-(--on-primary-soft)" : "text-(--text-muted)"} size={18} />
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
        <Input aria-label="Search for a skill" autoFocus className="pl-9" maxLength={50} onChange={(event) => setQuery(event.target.value)} placeholder="Search, for example React or Public Speaking" value={query} />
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
          <button
            className="inline-flex items-center gap-1 rounded-md border border-dashed border-(--line-strong) px-2.5 py-1.5 text-[13px] font-semibold text-(--primary-text) transition-colors duration-150 hover:border-(--primary-solid)"
            onClick={() => onPick({ name: query.trim() })}
            type="button"
          >
            <Plus size={13} /> Add &ldquo;{query.trim()}&rdquo;
          </button>
        )}
      </div>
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

function PreviewCard({ type, skillName, category, details }: { type: SkillType; skillName: string; category?: string; details: SkillDetails }) {
  const teaching = type === "teach";
  const { score, tips } = listingStrength(type, details);

  return (
    <div className="grid gap-3 lg:sticky lg:top-22">
      <Card className="p-4">
        <p className="mb-3 text-xs font-semibold text-(--text-subtle)">How others will see it</p>
        <div className="flex items-start gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-(--primary-soft) text-(--on-primary-soft)">
            {teaching ? <Sparkles size={17} /> : <GraduationCap size={17} />}
          </span>
          <span className="grid min-w-0 flex-1">
            <strong className="truncate text-[15px] font-bold">{skillName || "Your skill"}</strong>
            <small className="truncate text-[12.5px] text-(--text-muted)">{category ?? "Category"}</small>
          </span>
          <Badge tone={teaching ? "primary" : "info"}>{teaching ? "Teaching" : "Learning"}</Badge>
        </div>
        <p className="mt-3 text-[13.5px] leading-5 wrap-anywhere text-(--text-muted)">
          {details.description.trim() || (teaching ? "Your description will appear here." : "Your learning goal will appear here.")}
        </p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          <Badge>{labelFor(SKILL_LEVELS, details.level)}</Badge>
          {teaching && details.years !== null && <Badge>{details.years} {details.years === 1 ? "year" : "years"}</Badge>}
          <Badge>{labelFor(SESSION_FORMATS, details.format)}</Badge>
          {details.availability.map((slot) => (
            <Badge key={slot}>{labelFor(SKILL_AVAILABILITY, slot)}</Badge>
          ))}
        </div>
      </Card>

      <Card className="p-4">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-sm font-bold">Listing strength</h2>
          <span className="font-heading text-lg font-extrabold tabular-nums">{score}%</span>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-(--surface-3)">
          <span className="block h-full rounded-full bg-(--primary-solid) transition-[width] duration-500 ease-smooth" style={{ width: `${score}%` }} />
        </div>
        {tips.length > 0 ? (
          <ul className="mt-3 grid gap-2">
            {tips.map((tip) => (
              <li className="flex items-start gap-2 text-[13px] text-(--text-muted)" key={tip}>
                <Lightbulb className="mt-0.5 shrink-0 text-(--text-subtle)" size={14} /> {tip}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 flex items-center gap-2 text-[13px] text-(--text-muted)">
            <Check className="text-(--primary-text)" size={14} strokeWidth={3} /> This listing is ready for matching.
          </p>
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
}

function SkillForm({ listing, initialType, initialSkillId, catalog }: FormProps) {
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
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const update = <K extends keyof SkillDetails>(key: K, value: SkillDetails[K]) => setDetails((current) => ({ ...current, [key]: value }));
  const toggleSlot = (slot: SkillAvailability) =>
    update("availability", details.availability.includes(slot) ? details.availability.filter((item) => item !== slot) : [...details.availability, slot]);

  const teaching = type === "teach";
  const skillMissing = !editing && (!picked || (!picked.id && !categoryId));

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (skillMissing) {
      setError(picked ? "Choose a category for your new skill." : "Choose a skill first.");
      return;
    }

    setSaving(true);
    setError("");

    try {
      if (listing) {
        await appFetch(`/api/me/skills/${listing.id}`, { method: "PATCH", body: details });
        toast.success(`${listing.skillName} was updated.`);
        router.push(`/skills/${listing.id}`);
      } else {
        const { id } = await appFetch<{ id: string }>("/api/me/skills", {
          method: "POST",
          body: { ...details, type, ...(picked?.id ? { skillId: picked.id } : { customName: picked?.name, categoryId }) },
        });
        toast.success(`${picked?.name} was added to your skills.`);
        router.push(`/skills/${id}`);
      }
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Your skill couldn't be saved. Please try again.");
      setSaving(false);
    }
  }

  return (
    <form className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]" onSubmit={handleSubmit}>
      <Card className="min-w-0">
        {!editing && (
          <>
            <Section title="What's this listing for?">
              <TypePicker onChange={setType} value={type} />
            </Section>
            <Section hint="Pick one from the list, or add your own." title="Which skill?">
              {catalog ? (
                <SkillPicker catalog={catalog} categoryId={categoryId} onCategory={setCategoryId} onPick={setPicked} picked={picked} />
              ) : (
                <RowsSkeleton label="Loading skills" rows={2} />
              )}
            </Section>
          </>
        )}

        <Section title={teaching ? "How experienced are you?" : "What's your current level?"}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Select label="Level" onChange={(value) => update("level", value as SkillDetails["level"])} options={SKILL_LEVELS} value={details.level} />
            {teaching && (
              <label className="grid gap-1 text-[12.5px] font-semibold text-(--text-muted)">
                Years of experience
                <Input
                  className="h-10 font-normal"
                  inputMode="numeric"
                  max={50}
                  min={0}
                  onChange={(event) => update("years", event.target.value === "" ? null : Math.min(50, Math.max(0, Math.trunc(Number(event.target.value)))))}
                  placeholder="Optional"
                  type="number"
                  value={details.years ?? ""}
                />
              </label>
            )}
          </div>
        </Section>

        <Section title={teaching ? "What can you teach?" : "What's your goal?"}>
          <textarea
            aria-label={teaching ? "Description" : "Learning goal"}
            className="w-full resize-y rounded-lg border border-(--line-strong) bg-(--surface) px-3 py-2.5 text-sm transition duration-150 outline-none placeholder:text-(--text-subtle) focus-visible:border-(--primary-solid) focus-visible:ring-4 focus-visible:ring-(--glow)"
            maxLength={MAX_DESCRIPTION_LENGTH}
            onChange={(event) => update("description", event.target.value)}
            placeholder={teaching ? "For example: components, hooks and building a small project together." : "For example: I want to build my first REST API and understand databases."}
            rows={4}
            value={details.description}
          />
          <p className="text-right text-xs text-(--text-subtle) tabular-nums">
            {details.description.length}/{MAX_DESCRIPTION_LENGTH}
          </p>
        </Section>

        <Section hint="Choose all that apply." title="When are you free?">
          <ChoiceChips label="Availability" onToggle={toggleSlot} options={SKILL_AVAILABILITY} selected={details.availability} />
        </Section>

        <Section title="How would you like to meet?">
          <ChoiceChips label="Session format" onToggle={(value) => update("format", value)} options={SESSION_FORMATS} selected={[details.format]} />
        </Section>

        <Section title="Visibility">
          <label className="flex cursor-pointer items-center justify-between gap-4">
            <span className="grid">
              <strong className="text-sm font-semibold">Show this skill to others</strong>
              <small className="text-[13px] text-(--text-muted)">Hidden skills stay here, but aren&apos;t used for matching.</small>
            </span>
            <Switch checked={details.visibility === "public"} onCheckedChange={(checked) => update("visibility", checked ? "public" : "hidden")} />
          </label>
        </Section>

        {error && <ErrorNote message={error} />}

        <footer className="flex justify-end gap-2 border-t border-(--line) p-4">
          <Button asChild variant="outline">
            <Link href={listing ? `/skills/${listing.id}` : "/skills"}>Cancel</Link>
          </Button>
          <Button disabled={saving} type="submit">
            {saving && <Spinner />}
            {editing ? "Save changes" : "Add skill"}
          </Button>
        </footer>
      </Card>

      <PreviewCard category={listing?.category ?? picked?.category} details={details} skillName={listing?.skillName ?? picked?.name ?? ""} type={type} />
    </form>
  );
}

export function NewSkillView({ initialType, initialSkillId }: { initialType: SkillType; initialSkillId?: string }) {
  const load = useCallback(() => appFetch<SkillCatalog>("/api/me/skills/catalog"), []);
  const { data, error } = useApiData(load);

  return (
    <>
      <Link className="mb-4 inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-(--text-muted) transition-colors duration-150 hover:text-(--text)" href="/skills">
        <ArrowLeft size={15} /> My skills
      </Link>
      <PageHeader description="Clear listings get better matches." title="Add a skill" />
      {error && <ErrorNote message={error} />}
      <SkillForm catalog={data} initialSkillId={initialSkillId} initialType={initialType} key={data ? "ready" : "loading"} />
    </>
  );
}

export function EditSkillView({ id }: { id: string }) {
  const load = useCallback(() => appFetch<SkillListing>(`/api/me/skills/${id}`), [id]);
  const { data, error, loading } = useApiData(load);

  return (
    <>
      <Link className="mb-4 inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-(--text-muted) transition-colors duration-150 hover:text-(--text)" href={`/skills/${id}`}>
        <ArrowLeft size={15} /> Back to skill
      </Link>
      <PageHeader description={data ? `${data.type === "teach" ? "Teaching" : "Learning"} ${data.skillName}` : "Update this listing."} title="Edit skill" />
      {error && <ErrorNote message={error} />}
      {loading && !data && (
        <Card>
          <RowsSkeleton label="Loading skill" rows={6} />
        </Card>
      )}
      {data && <SkillForm catalog={null} initialType={data.type} key={data.id} listing={data} />}
    </>
  );
}
