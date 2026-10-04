interface AuthHeadingProps {
    eyebrow: string;
    title: string;
    description: string;
}

export function AuthHeading({ eyebrow, title, description }: AuthHeadingProps) {
    return (
        <div className="mb-7">
            <span className="text-[11px] font-bold uppercase tracking-[1.2px] text-[#2c8a5c]">
                {eyebrow}
            </span>
            <h2 className="mt-2 mb-2 font-heading text-[clamp(28px,3vw,37px)] font-bold leading-[1.2] tracking-tight text-[#17241e] dark:text-white">
                {title}
            </h2>
            <p className="max-w-[460px] text-sm leading-relaxed text-[#718078] dark:text-[#8a9e93]">
                {description}
            </p>
        </div>
    );
}