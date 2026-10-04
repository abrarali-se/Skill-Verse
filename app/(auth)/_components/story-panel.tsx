import { Brand } from "@/components/shared/brand";
import { Icon } from "@/components/shared/icons";

export function StoryPanel() {
    return (
        <aside className="relative hidden min-h-screen flex-col overflow-hidden p-[44px_8%] text-white lg:flex bg-[radial-gradient(circle_at_16%_84%,rgba(142,211,172,0.19),transparent_28%),linear-gradient(145deg,#102d24_0%,#174534_57%,#1e5941_100%)]">
            {/* Grid overlay */}
            <div
                className="pointer-events-none absolute inset-0"
                style={{
                    backgroundImage:
                        "linear-gradient(rgba(255,255,255,0.025) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.025) 1px, transparent 1px)",
                    backgroundSize: "42px 42px",
                    maskImage: "linear-gradient(to bottom, black, transparent 80%)",
                    WebkitMaskImage: "linear-gradient(to bottom, black, transparent 80%)",
                }}
            />

            {/* Decorative glows */}
            <div className="absolute -right-[240px] -top-[140px] h-[440px] w-[440px] rounded-full border border-white/10" />
            <div className="absolute -left-[190px] bottom-[60px] h-[280px] w-[280px] rounded-full border border-white/10" />

            {/* Brand */}
            <div className="relative z-10">
                <Brand light />
            </div>

            {/* Main content */}
            <div className="relative z-10 my-auto w-[min(520px,94%)]">
                <span className="inline-flex items-center gap-2 rounded-full border border-white/[0.13] bg-white/[0.06] px-3 py-[7px] text-xs font-bold uppercase tracking-[0.7px] text-[#b9e4cc]">
                    <Icon name="sparkles" size={15} />
                    Skill-Verse
                </span>

                <h1 className="mt-6 mb-5 max-w-[450px] font-heading text-[clamp(38px,4vw,56px)] font-bold leading-[1.08] tracking-[-2px]">
                    Learn. Share. Build.
                </h1>

                <p className="max-w-[410px] text-base leading-[1.7] text-white/70">
                    One place to grow your skills with the right people.
                </p>

                {/* Community card */}
                <div className="mt-11 flex w-fit items-center gap-[17px] rounded-2xl border border-white/[0.11] bg-white/[0.07] p-[14px_18px] backdrop-blur-[10px]">
                    <div className="flex">
                        {[
                            { initials: "AK", bg: "bg-[#4d9472]", text: "text-white" },
                            { initials: "SA", bg: "bg-[#f2d49e]", text: "text-[#173c2f]" },
                            { initials: "MS", bg: "bg-[#d1c5ec]", text: "text-[#173c2f]" },
                            { initials: "+2k", bg: "bg-[#2c6b50]", text: "text-white" },
                        ].map((a, i) => (
                            <span
                                key={a.initials}
                                className={`grid h-[34px] w-[34px] place-items-center rounded-full border-2 border-[#1c4d3a] text-[10px] font-extrabold ${a.bg} ${a.text} ${i > 0 ? "-ml-2" : ""
                                    }`}
                            >
                                {a.initials}
                            </span>
                        ))}
                    </div>
                    <div>
                        <strong className="block text-[13px] font-bold">
                            2,000+ active members
                        </strong>
                        <small className="mt-1 block text-[11px] text-white/[0.58]">
                            Learning together this week
                        </small>
                    </div>
                </div>
            </div>

            {/* Footer */}
            <footer className="relative z-10 text-[11px] text-white/[0.38]">
                © 2025 Skill-Verse · Learn with confidence.
            </footer>
        </aside>
    );
}