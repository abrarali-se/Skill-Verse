interface AuthHeadingProps {
    eyebrow: string;
    title: string;
    description: string;
}

export function AuthHeading({ eyebrow, title, description }: AuthHeadingProps) {
    return (
        <div className="mb-7">
            <span className="auth-heading-eyebrow text-[11px] font-bold uppercase tracking-[1.2px] text-auth-accent">
                {eyebrow}
            </span>
            <h2 className="mb-[9px] mt-[9px] font-heading text-[clamp(28px,3vw,37px)] font-bold leading-[1.2] tracking-[-1.2px] text-auth-foreground dark:text-[#ffffff]">
                {title}
            </h2>
            <p className="m-0 max-w-[460px] text-[14px] leading-[1.55] text-auth-muted">
                {description}
            </p>
        </div>
    );
}