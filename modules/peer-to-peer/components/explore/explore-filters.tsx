"use client";

import { Search, SlidersHorizontal, X } from "lucide-react";
import { useCallback, useState } from "react";

import { Select } from "@/components/app-ui/select";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { SKILL_AVAILABILITY, SKILL_LEVELS } from "@/modules/peer-to-peer/lib/skills";
import { BottomSheet, ChoiceRow } from "@/shared/ui/bottom-sheet";
import { EXPLORE_TABS, type ExploreTab } from "./explore-memory";

export interface ExploreFilterValues {
  query: string;
  category: string;
  level: string;
  availability: string;
}

interface Props {
  values: ExploreFilterValues;
  categories: string[];
  onChange: (values: ExploreFilterValues) => void;
  tab: ExploreTab;
  onTab: (tab: ExploreTab) => void;
}

const EMPTY = { category: "", level: "", availability: "" };

/** Phones: filters in a sheet that slides up from the bottom, like a shopping app. */
function FilterSheet({ open, values, categories, onChange, onClose }: { open: boolean; values: ExploreFilterValues; categories: string[]; onChange: (values: ExploreFilterValues) => void; onClose: () => void }) {
  const set = (field: keyof ExploreFilterValues) => (value: string) => onChange({ ...values, [field]: value });
  return (
    <BottomSheet
      footer={
        <>
          <Button onClick={() => onChange({ ...values, ...EMPTY })} type="button" variant="outline">Clear all</Button>
          <Button onClick={onClose} type="button">Show results</Button>
        </>
      }
      onClose={onClose}
      open={open}
      title="Filters"
    >
      <ChoiceRow onPick={set("level")} options={[{ value: "", label: "Any level" }, ...SKILL_LEVELS]} title="Level" value={values.level} />
      <ChoiceRow onPick={set("availability")} options={[{ value: "", label: "Any time" }, ...SKILL_AVAILABILITY]} title="When they're free" value={values.availability} />
      <ChoiceRow onPick={set("category")} options={[{ value: "", label: "All" }, ...categories.map((name) => ({ value: name, label: name }))]} title="Category" value={values.category} />
    </BottomSheet>
  );
}

/**
 * The search and filters, pinned under the top bar while the list scrolls.
 * Wide screens: one white search bar with the filters inside it.
 * Phones: a rounded search field, a Filters button that opens a sheet, and the tabs.
 */
export function ExploreFilters({ values, categories, onChange, tab, onTab }: Props) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const closeSheet = useCallback(() => setSheetOpen(false), []);
  const set = (field: keyof ExploreFilterValues) => (value: string) => onChange({ ...values, [field]: value });
  const active = [values.category, values.level, values.availability].filter(Boolean).length;

  return (
    <div className="sticky top-14 z-20 -mx-3.5 mb-3 bg-(--page-cool)/92 px-3.5 pt-1 pb-2.5 backdrop-blur-md sm:top-16 sm:-mx-6 sm:mb-5 sm:px-6 sm:pt-3 sm:pb-3 lg:-mx-8 lg:px-8">
      {/* Wide screens */}
      <div className="hidden items-center rounded-2xl border border-(--line) bg-(--surface) p-1.5 shadow-(--shadow-sm) sm:flex [&_[role=combobox]]:h-11 [&_[role=combobox]]:rounded-xl [&_[role=combobox]]:border-transparent">
        <label className="relative flex min-w-0 flex-1 items-center">
          <span className="sr-only">Search by skill</span>
          <Search className="pointer-events-none absolute left-3.5 text-(--text-subtle)" size={18} />
          <input className="h-11 w-full rounded-xl bg-transparent pr-3 pl-11 text-[15px] outline-none placeholder:text-(--text-subtle)" onChange={(event) => set("query")(event.target.value)} placeholder="Search skills, like React or Photoshop" value={values.query} />
          {values.query && <button aria-label="Clear search" className="absolute right-2 grid size-7 place-items-center rounded-full text-(--text-subtle) hover:bg-(--surface-2)" onClick={() => set("query")("")} type="button"><X size={15} /></button>}
        </label>
        <span aria-hidden className="mx-1 h-7 w-px bg-(--line)" />
        <Select ariaLabel="Category" className="w-44 shrink-0" onChange={set("category")} options={[{ value: "", label: "All categories" }, ...categories.map((name) => ({ value: name, label: name }))]} value={values.category} />
        <span aria-hidden className="mx-1 h-7 w-px bg-(--line)" />
        <Select ariaLabel="Level" className="w-36 shrink-0" onChange={set("level")} options={[{ value: "", label: "Any level" }, ...SKILL_LEVELS]} value={values.level} />
        <span aria-hidden className="mx-1 h-7 w-px bg-(--line)" />
        <Select ariaLabel="When" className="w-36 shrink-0" onChange={set("availability")} options={[{ value: "", label: "Any time" }, ...SKILL_AVAILABILITY]} value={values.availability} />
      </div>

      {/* Phones */}
      <div className="grid gap-2.5 sm:hidden">
        <div className="flex items-center gap-2">
          <label className="relative flex min-w-0 flex-1 items-center">
            <span className="sr-only">Search by skill</span>
            <Search className="pointer-events-none absolute left-3.5 text-(--text-subtle)" size={17} />
            <input className="h-11 w-full rounded-full border border-(--line) bg-(--surface) pr-9 pl-10 text-[15px] shadow-(--shadow-sm) outline-none focus:border-(--primary-solid)" enterKeyHint="search" onChange={(event) => set("query")(event.target.value)} placeholder="Search skills" type="search" value={values.query} />
            {values.query && <button aria-label="Clear search" className="absolute right-2 grid size-7 place-items-center rounded-full text-(--text-subtle)" onClick={() => set("query")("")} type="button"><X size={15} /></button>}
          </label>
          <button aria-label={`Filters${active ? `, ${active} on` : ""}`} className="relative grid size-11 shrink-0 place-items-center rounded-full border border-(--line) bg-(--surface) shadow-(--shadow-sm)" onClick={() => setSheetOpen(true)} type="button">
            <SlidersHorizontal size={18} />
            {active > 0 && <span className="absolute -top-0.5 -right-0.5 grid size-5 place-items-center rounded-full bg-(--primary-solid) text-[11px] font-bold text-(--on-primary)">{active}</span>}
          </button>
        </div>
        <div className="grid grid-cols-3 rounded-full bg-(--surface-2) p-1" role="tablist" aria-label="Which posts">
          {EXPLORE_TABS.map((item) => (
            <button aria-selected={tab === item} className={cn("h-8 rounded-full text-[13px] font-semibold transition-colors duration-150", tab === item ? "bg-(--surface) text-(--text) shadow-(--shadow-sm)" : "text-(--text-muted)")} key={item} onClick={() => onTab(item)} role="tab" type="button">
              {item}
            </button>
          ))}
        </div>
      </div>

      <FilterSheet categories={categories} onChange={onChange} onClose={closeSheet} open={sheetOpen} values={values} />
    </div>
  );
}
