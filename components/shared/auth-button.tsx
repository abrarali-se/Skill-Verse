import { cn } from "@/lib/utils/cn";

interface AuthButtonProps {
    children: React.ReactNode;
    type?: "button" | "submit";
    variant?: "primary" | "secondary" | "ghost";
    onClick?: () => void;
    className?: string;
}

export function AuthButton({
    children,
    type = "button",
    variant = "primary",
    onClick,
    className,
}: AuthButtonProps) {
    return (
        <button
            type={type}
            onClick={onClick}
            className={cn(
                "flex min-h-[50px] items-center justify-center gap-2.5 rounded-[11px] px-[18px] text-[13px] font-bold transition-all duration-150 hover:-translate-y-px",
                variant === "primary" &&
                "border border-[#226f49] bg-[#247b50] text-white shadow-[0_8px_20px_rgba(26,102,65,0.17)] hover:bg-[#1d6b44] hover:shadow-[0_10px_24px_rgba(26,102,65,0.22)]",
                variant === "secondary" &&
                "border border-[#dce4df] bg-white text-[#31463b] dark:border-[#2a3a32] dark:bg-[#162820] dark:text-[#b9e4cc]",
                variant === "ghost" &&
                "border-0 bg-transparent text-[#247b50] dark:text-[#8ed3ac]",
                className
            )}
        >
            {children}
        </button>
    );
}