import { Brand } from "@/components/shared/brand";
import { Icon } from "@/components/shared/icons";
import { AUTH_STORY_META, type AuthScreen } from "@/types/auth";

interface StoryPanelProps {
  screen: AuthScreen;
}

export function StoryPanel({ screen }: StoryPanelProps) {
  const story = AUTH_STORY_META[screen];

  return (
    <aside className="relative hidden min-h-svh flex-col overflow-hidden bg-[#173c2f] px-[8%] py-11 text-white lg:flex">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.025)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.025)_1px,transparent_1px)] bg-size-[42px_42px] mask-[linear-gradient(to_bottom,black,transparent_80%)]"
      />
      <div aria-hidden="true" className="absolute -right-60 -top-35 size-110 rounded-full border border-white/10" />
      <div aria-hidden="true" className="absolute -left-47.5 bottom-15 size-70 rounded-full border border-white/10" />
      <div className="relative z-10">
        <Brand light />
      </div>
      <div className="relative z-10 my-auto w-[min(520px,94%)]">
        <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-[12px] font-bold uppercase tracking-wider text-emerald-300">
          <Icon name="sparkles" size={15} />
          {story.eyebrow}
        </span>
        <h1 className="mb-5 mt-6 max-w-112.5 font-heading text-[clamp(38px,4vw,56px)] font-bold leading-[1.08] tracking-tight">
          {story.title}
          <span className="block bg-linear-to-r from-emerald-200 to-teal-400 bg-clip-text text-transparent">
            {story.highlight}
          </span>
        </h1>
        <p className="m-0 max-w-102.5 text-[16px] leading-[1.7] text-white/70">
          {story.description}
        </p>
        <div className="mt-10 flex w-fit items-center gap-4 rounded-2xl border border-white/10 bg-white/5 p-[14px_18px] backdrop-blur-md">
          <div className="flex">
            {[
              { initials: "AK", color: "bg-[#4d9472] text-white" },
              { initials: "SA", color: "bg-[#f2d49e] text-[#173c2f]" },
              { initials: "MS", color: "bg-[#d1c5ec] text-[#173c2f]" },
              { initials: "+2k", color: "bg-[#2c6b50] text-white" },
            ].map((member, index) => (
              <span
                key={member.initials}
                className={`grid size-8 place-items-center rounded-full border-2 border-[#1c4d3a] text-[10px] font-extrabold ${member.color} ${index > 0 ? "-ml-2" : ""}`}
              >
                {member.initials}
              </span>
            ))}
          </div>
          <div>
            <strong className="block text-[13px]">2,000+ active members</strong>
            <small className="mt-1 block text-[11px] text-white/60">
              Learning together this week
            </small>
          </div>
        </div>
      </div>
      <footer className="relative z-10 text-[11px] text-white/40">
        © 2025 Skill-Verse · Learn with confidence.
      </footer>
    </aside>
  );
}