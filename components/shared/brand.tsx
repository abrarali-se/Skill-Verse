import { BookOpen } from "lucide-react";
import { cn } from "@/lib/utils";

interface BrandProps {
  light?: boolean;
}

export function Brand({ light = false }: BrandProps) {
  return (
    <div
      className={cn(
        "flex items-center gap-2.5 font-heading text-[20px] font-extrabold tracking-[-0.5px]",
        light ? "text-white" : "text-foreground"
      )}
    >
      <BookOpen 
        className={cn(
          "h-7 w-7", 
          light ? "text-white" : "text-primary"
        )} 
        strokeWidth={2.5}
      />
      <span>
        Skill
        <span className={cn(light ? "text-accent" : "text-primary")}>
          Verse
        </span>
      </span>
    </div>
  );
}