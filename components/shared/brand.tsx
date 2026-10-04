import { Icon } from "@/components/shared/icons";
import { cn } from "@/lib/utils/cn";

interface BrandProps {
    light?: boolean;
}

export function Brand({ light = false }: BrandProps) {
    return (
        <div
            className={cn(
                "flex items-center gap-2.5 font-heading text-xl font-extrabold tracking-tight",
                light ? "text-white" : "text-[#163f30] dark:text-white"
            )}
        >
            <span
                className={cn(
                    "grid h-[38px] w-[38px] place-items-center rounded-[11px] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.12)]",
                    light
                        ? "bg-white text-[#163f30]"
                        : "bg-[#2c8a5c] text-white"
                )}
            >
                <Icon name="book" size={21} />
            </span>
            <span>
                Skill
                <span className={cn(light ? "text-[#8ed3ac]" : "text-[#50aa79]")}>
                    Verse
                </span>
            </span>
        </div>
    );
}