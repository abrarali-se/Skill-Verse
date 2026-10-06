import { Icon } from "@/components/shared/icons";
import { cn } from "@/lib/utils/cn";

interface BrandProps {
    light?: boolean;
}

export function Brand({ light = false }: BrandProps) {
    return (
        <div
            className={cn(
                "flex items-center gap-[11px] font-heading text-[20px] font-extrabold tracking-[-0.5px]",
                light ? "text-[#ffffff]" : "text-auth-brand-foreground"
            )}
        >
            <span
                className={cn(
                    "grid h-[38px] w-[38px] place-items-center rounded-[11px] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.12)]",
                    light ? "bg-[#ffffff] text-auth-brand-mark-foreground" : "bg-auth-primary text-[#ffffff]"
                )}
            >
                <Icon name="book" size={21} />
            </span>
            <span>
                Skill
                <span className={cn(light ? "text-[#8ed3ac]" : "text-auth-brand-highlight")}>Verse</span>
            </span>
        </div>
    );
}