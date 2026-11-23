"use client";

import { Search, SlidersHorizontal } from "lucide-react";
import { useState } from "react";

import { Select } from "@/components/app-ui/select";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { SKILL_AVAILABILITY, SKILL_LEVELS } from "@/modules/peer-to-peer/lib/skills";
import { FilterBar } from "@/shared/ui/page-parts";

export interface ExploreFilterValues {
  query: string;
  category: string;
  level: string;
  availability: string;
}

/**
 * One row on wide screens: search, then three dropdowns.
 * On phones the dropdowns fold behind a "Filters" button, so results stay near the top.
 */
export function ExploreFilters({ values, categories, onChange }: { values: ExploreFilterValues; categories: string[]; onChange: (values: ExploreFilterValues) => void }) {
  const [open, setOpen] = useState(false);
  const set = (field: keyof ExploreFilterValues) => (value: string) => onChange({ ...values, [field]: value });
  const active = [values.category, values.level, values.availability].filter(Boolean).length;

  return (
    <FilterBar sticky>
      <div className="flex gap-2 md:flex-1">
        <label className="relative flex-1">
          <span className="sr-only">Search by skill</span>
          <Search className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-(--text-subtle)" size={17} />
          <input
            className="h-11 w-full rounded-xl bg-(--surface-2) pr-3 pl-10 text-[15px] outline-none transition duration-150 placeholder:text-(--text-subtle) focus:bg-(--surface) focus:ring-2 focus:ring-(--primary-solid)"
            onChange={(event) => set("query")(event.target.value)}
            placeholder="Search by skill"
            value={values.query}
          />
        </label>
        <Button aria-expanded={open} className="h-11 md:hidden" onClick={() => setOpen((value) => !value)} type="button" variant="outline">
          <SlidersHorizontal size={16} /> Filters{active ? ` (${active})` : ""}
        </Button>
      </div>
      <div className={cn("grid-cols-1 gap-2 sm:grid-cols-3 md:grid md:w-[34rem] md:shrink-0", open ? "grid" : "hidden")}>
        <Select ariaLabel="Category" onChange={set("category")} options={[{ value: "", label: "All categories" }, ...categories.map((name) => ({ value: name, label: name }))]} value={values.category} />
        <Select ariaLabel="Level" onChange={set("level")} options={[{ value: "", label: "Any level" }, ...SKILL_LEVELS]} value={values.level} />
        <Select ariaLabel="When" onChange={set("availability")} options={[{ value: "", label: "Any time" }, ...SKILL_AVAILABILITY]} value={values.availability} />
      </div>
    </FilterBar>
  );
}
