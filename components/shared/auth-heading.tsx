interface AuthHeadingProps {
    eyebrow: string;
    title: string;
    description: string;
}

export function AuthHeading({ eyebrow, title, description }: AuthHeadingProps) {
    return (
        <div className="mb-7">
            <span className="text-[11px] font-bold uppercase tracking-[1.2px] text-[#247b50] dark:text-[#8ed3ac]">
                {eyebrow}
            </span>
            <h2 className="mb-[9px] mt-[9px] font-heading text-[clamp(28px,3vw,37px)] font-bold leading-[1.2] tracking-[-1.2px] text-[#17241e] dark:text-[#ffffff]">
                {title}
            </h2>
            <p className="m-0 max-w-[460px] text-[14px] leading-[1.55] text-[#718078] dark:text-[#8a9e93]">
                {description}
            </p>
        </div>
    );
}