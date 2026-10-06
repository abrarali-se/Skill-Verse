import { cn } from "@/lib/utils/cn";

interface AuthButtonProps {
    children: React.ReactNode;
    type?: "button" | "submit";
    variant?: "primary" | "secondary" | "ghost";
    onClick?: () => void;
}

export function AuthButton({
    children,
    type = "button",
    variant = "primary",
    onClick,
}: AuthButtonProps) {
    return (
        <button
            type={type}
            onClick={onClick}
            className={cn(
                "flex min-h-12.5 items-center justify-center gap-2.5 rounded-[11px] px-4.5 text-[13px] font-bold transition-all duration-150 hover:-translate-y-px",
                variant === "primary" &&
                "border border-auth-action-border bg-auth-primary text-white shadow-[0_8px_20px_rgba(26,102,65,0.17)] hover:bg-auth-primary-hover hover:shadow-[0_10px_24px_rgba(26,102,65,0.22)]",
                variant === "secondary" &&
                "border border-auth-border bg-auth-secondary-surface text-auth-secondary-foreground",
                variant === "ghost" && "border-0 bg-transparent text-auth-primary"
            )}
        >
            {children}
        </button>
    );
}