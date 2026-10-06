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
      className="relative hidden min-h-svh flex-col overflow-hidden text-white lg:flex"
      style={{
        background: "var(--auth-story-background)",
        padding: "44px 8%",
      }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.025) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.025) 1px, transparent 1px)",
          backgroundSize: "42px 42px",
          maskImage: "linear-gradient(to bottom, black, transparent 80%)",
          WebkitMaskImage: "linear-gradient(to bottom, black, transparent 80%)",
        }}
      />

      <div aria-hidden="true" className="absolute -right-[240px] -top-[140px] size-[440px] rounded-full border border-white/10" />
      <div aria-hidden="true" className="absolute -left-[190px] bottom-[60px] size-[280px] rounded-full border border-white/10" />

      <div className="relative z-10">
        <Brand light />
      </div>

      <div className="relative z-10 w-[min(520px,94%)]" style={{ marginBlock: "auto" }}>
        <span className="inline-flex items-center gap-2 rounded-full border border-white/[0.13] bg-white/[0.06] px-3 py-[7px] text-[12px] font-bold uppercase tracking-[0.7px] text-auth-story-accent">
          <Icon name="sparkles" size={15} />
          {story.eyebrow}
        </span>

        <h1 className="mb-[19px] mt-[25px] max-w-[450px] font-heading text-[clamp(38px,4vw,56px)] font-bold leading-[1.08] tracking-[-2px]">
          {story.title}
          <span className="block bg-gradient-to-r from-auth-story-highlight-start to-auth-story-highlight-end bg-clip-text text-transparent">
            {story.highlight}
          </span>
        </h1>

        <p className="m-0 max-w-[410px] text-[16px] leading-[1.7] text-white/70">
          {story.description}
        </p>

        <div className="mt-[43px] flex w-fit items-center gap-[17px] rounded-2xl border border-white/[0.11] bg-white/[0.07] p-[14px_18px] backdrop-blur-[10px]">
          <div className="flex">
            {[
              { initials: "AK", color: "bg-[#4d9472] text-white" },
              { initials: "SA", color: "bg-[#f2d49e] text-[#173c2f]" },
              { initials: "MS", color: "bg-[#d1c5ec] text-[#173c2f]" },
              { initials: "+2k", color: "bg-[#2c6b50] text-white" },
            ].map((member, index) => (
              <span
                key={member.initials}
                className={`grid size-[34px] place-items-center rounded-full border-2 border-[#1c4d3a] text-[10px] font-extrabold ${member.color} ${index > 0 ? "-ml-2" : ""}`}
              >
                {member.initials}
              </span>
            ))}
          </div>
          <div>
            <strong className="block text-[13px]">2,000+ active members</strong>
            <small className="mt-[3px] block text-[11px] text-white/[0.58]">
              Learning together this week
            </small>
          </div>
        </div>
      </div>

      <footer className="relative z-10 text-[11px] text-white/[0.38]">
        © 2025 Skill-Verse · Learn with confidence.
      </footer>
    </aside>
  );
}
