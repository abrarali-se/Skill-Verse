import { BookOpen } from "lucide-react";
import { cn } from "@/lib/utils";

interface BrandProps {
  light?: boolean;
  /** Shows the book icon inside a solid rounded square. */
  tile?: boolean;
}

export function Brand({ light = false, tile = false }: BrandProps) {
  return (
    <div
      className={cn(
        "flex items-center gap-2.5 font-heading text-[20px] font-extrabold tracking-[-0.5px]",
        light ? "text-white" : "text-foreground"
      )}
    >
      {tile ? (
        <span className="grid size-9.5 place-items-center rounded-[11px] bg-primary text-primary-foreground">
          <BookOpen className="size-5" strokeWidth={2.25} />
        </span>
      ) : (
        <BookOpen
          className={cn(
            "h-7 w-7",
            light ? "text-white" : "text-primary"
          )}
          strokeWidth={2.5}
        />
      )}
      <span>
        Skill
        <span className={cn(light ? "text-[var(--deep-accent)]" : "text-[var(--primary-text)]")}>
          Verse
        </span>
      </span>
    </div>
  );
}
