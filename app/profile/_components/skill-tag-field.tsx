"use client";

import * as React from "react";
import { Loader2 } from "lucide-react";
import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxItem,
  ComboboxList,
  ComboboxValue,
  useComboboxAnchor,
} from "@/components/ui/combobox";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/client";

interface SkillTagFieldProps {
  label: string;
  skills: string[];
  onSkillsChange: (skills: string[]) => void;
  placeholder: string;
}

export function SkillTagField({
  label,
  skills,
  onSkillsChange,
  placeholder,
}: SkillTagFieldProps) {
  const anchor = useComboboxAnchor();
  const client = createClient();

  const [search, setSearch] = React.useState("");
  const [options, setOptions] = React.useState<string[]>([]);
  const [isLoading, setIsLoading] = React.useState(false);

  // Debounced search query against the Supabase `skills` table
  React.useEffect(() => {
    const timer = setTimeout(async () => {
      if (!search.trim()) {
        setOptions([]);
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      const { data, error } = await client
        .from("skills")
        .select("name")
        .ilike("name", `%${search.trim()}%`)
        .limit(10);

      if (!error && data) {
        setOptions(data.map((item: { name: string }) => item.name));
      }
      setIsLoading(false);
    }, 300);

    return () => clearTimeout(timer);
  }, [search, client]);

  // Combine selected skills and fetched search options so chips and dropdown items render correctly
  const allItems = Array.from(new Set([...skills, ...options]));

  return (
    <div className="space-y-2">
      <Label className="text-sm font-bold">
        {label} <span className="text-destructive">*</span>
      </Label>

      <Combobox
        multiple
        autoHighlight
        items={allItems}
        value={skills}
        onValueChange={onSkillsChange}
      >
        <ComboboxChips ref={anchor} className="w-full min-h-12 rounded-xl bg-background px-3 py-2">
          <ComboboxValue>
            {(values: string[]) => (
              <React.Fragment>
                {values.map((value) => (
                  <ComboboxChip key={value}>{value}</ComboboxChip>
                ))}
                <ComboboxChipsInput
                  placeholder={skills.length ? "Add another…" : placeholder}
                  value={search}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setSearch(e.target.value)
                  }
                />
              </React.Fragment>
            )}
          </ComboboxValue>
        </ComboboxChips>

        <ComboboxContent anchor={anchor}>
          {isLoading ? (
            <div className="flex items-center justify-center gap-2 py-4 text-xs text-muted-foreground">
              <Loader2 className="animate-spin" size={14} /> Searching skills...
            </div>
          ) : (
            <>
              <ComboboxEmpty>
                {search.trim()
                  ? "No skills found. Press Enter or select to add custom skill."
                  : "Type to search skills..."}
              </ComboboxEmpty>
              <ComboboxList>
                {(item: string) => (
                  <ComboboxItem key={item} value={item}>
                    {item}
                  </ComboboxItem>
                )}
              </ComboboxList>
            </>
          )}
        </ComboboxContent>
      </Combobox>

      <p className="text-[11px] text-muted-foreground">
        Type to search skills from the database, or press Enter to add a custom skill.
      </p>
    </div>
  );
}