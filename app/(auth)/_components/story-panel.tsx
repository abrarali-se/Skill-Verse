import { Brand } from "@/components/shared/brand";
import { Icon } from "@/components/shared/icons";
import { AUTH_STORY_META, type AuthScreen } from "@/types/auth";

interface StoryPanelProps {
    screen: AuthScreen;
}

export function StoryPanel({ screen }: StoryPanelProps) {
    const story = AUTH_STORY_META[screen];

    return (
        <aside
            className="relative hidden min-h-[100svh] flex-col overflow-hidden text-[#ffffff] lg:flex"
            style={{
                background:
                    "radial-gradient(circle at 16% 84%, rgba(142,211,172,0.19), transparent 28%), linear-gradient(145deg, #102d24 0%, #174534 57%, #1e5941 100%)",
                padding: "44px 8%",
            }}
        >
            {/* Grid pattern */}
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

            {/* Glows */}
            <div className="absolute -right-[240px] -top-[140px] h-[440px] w-[440px] rounded-full border border-white/10" />
            <div className="absolute -left-[190px] bottom-[60px] h-[280px] w-[280px] rounded-full border border-white/10" />

            {/* Brand */}
            <div className="relative z-10">
                <Brand light />
            </div>

            {/* Content */}
            <div className="relative z-10 w-[min(520px,94%)]" style={{ marginBlock: "auto" }}>
                <span className="inline-flex items-center gap-2 rounded-full border border-white/[0.13] bg-white/[0.06] px-3 py-[7px] text-[12px] font-bold uppercase tracking-[0.7px] text-[#b9e4cc]">
                    <Icon name="sparkles" size={15} />
                    {story.eyebrow}
                </span>

                <h1 className="mb-[19px] mt-[25px] max-w-[450px] font-heading text-[clamp(38px,4vw,56px)] font-bold leading-[1.08] tracking-[-2px]">
                    {story.title}
                    <span className="block bg-gradient-to-r from-[#b4ebc9] to-[#70c995] bg-clip-text text-transparent">
                        {story.highlight}
                    </span>
                </h1>

                <p className="m-0 max-w-[410px] text-[16px] leading-[1.7] text-[#ffffffb3]">
                    {story.description}
                </p>

                {/* Community card */}
                <div className="mt-[43px] flex w-fit items-center gap-[17px] rounded-2xl border border-white/[0.11] bg-white/[0.07] p-[14px_18px] backdrop-blur-[10px]">
                    <div className="flex">
                        {[
                            { init: "AK", cls: "bg-[#4d9472] text-[#ffffff]" },
                            { init: "SA", cls: "bg-[#f2d49e] text-[#173c2f] -ml-2" },
                            { init: "MS", cls: "bg-[#d1c5ec] text-[#173c2f] -ml-2" },
                            { init: "+2k", cls: "bg-[#2c6b50] text-[#ffffff] -ml-2" },
                        ].map((a) => (
                            <span
                                key={a.init}
                                className={`grid h-[34px] w-[34px] place-items-center rounded-full border-2 border-[#1c4d3a] text-[10px] font-extrabold ${a.cls}`}
                            >
                                {a.init}
                            </span>
                        ))}
                    </div>
                    <div>
                        <strong className="block text-[13px]">2,000+ active members</strong>
                        <small className="mt-[3px] block text-[11px] text-[#ffffff94]">
                            Learning together this week
                        </small>
                    </div>
                </div>
            </div>

            {/* Footer */}
            <footer className="relative z-10 text-[11px] text-[#ffffff61]">
                © 2025 Skill-Verse · Learn with confidence.
            </footer>
        </aside>
    );
}