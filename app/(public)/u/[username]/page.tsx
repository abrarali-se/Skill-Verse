import { ArrowRight, ArrowUpRight, CalendarDays, Link2, MapPin, ShieldCheck, Sparkles, Star } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Brand } from "@/components/shared/brand";
import { Button } from "@/components/ui/button";
import { labelFor, SKILL_LEVELS } from "@/modules/peer-to-peer/lib/skills";
import { loadPublicProfile } from "@/modules/peer-to-peer/server/public-profile";
import { LINK_LABELS, linkKind } from "@/shared/account/portfolio";

type Props = { params: Promise<{ username: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const profile = await loadPublicProfile((await params).username);
  if (!profile) return { title: "Portfolio not found | Skill-Verse", robots: { index: false } };
  const description = profile.headline || `${profile.name}'s skills, projects and reviews on Skill-Verse.`;
  return {
    title: `${profile.name} | Skill-Verse portfolio`,
    description,
    openGraph: { title: `${profile.name} on Skill-Verse`, description, images: profile.bannerUrl ? [profile.bannerUrl] : undefined },
  };
}

const monthYear = (value: string) => new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric" }).format(new Date(value));
const host = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
};

/** A member's public portfolio. Anyone with the link can view it; only they can turn it on. */
export default async function PublicPortfolioPage({ params }: Props) {
  const profile = await loadPublicProfile((await params).username);
  if (!profile) notFound();
  const first = profile.name.split(" ")[0];

  return (
    <div className="min-h-svh bg-(--bg) text-(--text)">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-5 py-5 sm:px-8">
        <Link aria-label="Skill-Verse home" href="/"><Brand /></Link>
        <Button asChild className="rounded-full" size="sm" variant="outline"><Link href="/signup">Join Skill-Verse</Link></Button>
      </header>

      <main className="mx-auto max-w-5xl px-5 pb-20 sm:px-8">
        {/* Banner and identity */}
        <section className="overflow-hidden rounded-3xl border border-(--line) bg-(--surface)">
          <div className="relative aspect-[4/1] min-h-32 bg-[repeating-linear-gradient(135deg,var(--surface-2)_0_14px,var(--surface-3)_14px_15px)]">
            {profile.bannerUrl && <Image alt="" className="object-cover" fill priority sizes="(min-width: 1024px) 64rem, 100vw" src={profile.bannerUrl} unoptimized />}
          </div>
          <div className="flex flex-wrap items-end gap-5 px-6 pb-6 sm:px-8">
            <span className="relative -mt-12 grid size-24 shrink-0 place-items-center overflow-hidden rounded-full border-4 border-(--surface) bg-(--primary-soft) font-heading text-2xl font-bold text-(--on-primary-soft) sm:size-28">
              {profile.avatarUrl ? <Image alt="" className="object-cover" fill sizes="112px" src={profile.avatarUrl} unoptimized /> : profile.initials}
            </span>
            <div className="min-w-0 flex-1 pt-4">
              <h1 className="font-heading text-[clamp(1.9rem,4vw,2.6rem)] leading-tight font-bold tracking-[-0.03em]">{profile.name}</h1>
              {profile.headline && <p className="mt-1 text-[17px] text-(--text-muted)">{profile.headline}</p>}
              <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[13.5px] text-(--text-subtle)">
                <span>@{profile.username}</span>
                {profile.location && <span className="inline-flex items-center gap-1"><MapPin size={13} /> {profile.location}</span>}
                <span className="inline-flex items-center gap-1"><CalendarDays size={13} /> Joined {monthYear(profile.joinedAt)}</span>
              </p>
            </div>
          </div>
        </section>

        <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_18rem]">
          <div className="grid content-start gap-10">
            {profile.bio && (
              <section>
                <h2 className="font-hand text-2xl text-(--primary-text)">about</h2>
                <p className="mt-2 text-[17px] leading-relaxed whitespace-pre-line">{profile.bio}</p>
              </section>
            )}

            {profile.portfolio.length > 0 && (
              <section>
                <h2 className="font-hand text-2xl text-(--primary-text)">things {first} has built</h2>
                <ol className="mt-3 grid gap-3">
                  {profile.portfolio.map((item, index) => (
                    <li className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-3 rounded-2xl border border-(--line) bg-(--surface) p-5 transition-colors duration-200 hover:border-(--line-strong)" key={item.id}>
                      <span className="font-serif text-3xl leading-none text-(--text-subtle) italic">{String(index + 1).padStart(2, "0")}</span>
                      <div className="min-w-0">
                        <h3 className="flex items-start justify-between gap-3 font-heading text-lg font-bold">
                          {item.title}
                          {item.url && (
                            <a className="inline-flex shrink-0 items-center gap-1 text-[13px] font-semibold text-(--primary-text) hover:underline" href={item.url} rel="noopener noreferrer nofollow" target="_blank">
                              {host(item.url)} <ArrowUpRight size={14} />
                            </a>
                          )}
                        </h3>
                        {item.description && <p className="mt-1.5 text-[15px] leading-relaxed text-(--text-muted)">{item.description}</p>}
                      </div>
                    </li>
                  ))}
                </ol>
              </section>
            )}

            {profile.reviews.length > 0 && (
              <section>
                <h2 className="font-hand text-2xl text-(--primary-text)">what swap partners say</h2>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  {profile.reviews.map((review, index) => (
                    <figure className="rounded-2xl border border-(--line) bg-(--surface) p-5" key={index}>
                      <span aria-label={`${review.stars} out of 5`} className="flex gap-0.5">
                        {Array.from({ length: 5 }, (_, star) => <Star className={star < review.stars ? "fill-current text-(--warning)" : "text-(--line-strong)"} key={star} size={14} />)}
                      </span>
                      <blockquote className="mt-2 font-serif text-[19px] leading-snug italic">&ldquo;{review.body}&rdquo;</blockquote>
                      <figcaption className="mt-2 text-[13px] text-(--text-subtle)">{review.by}, {monthYear(review.at)}</figcaption>
                    </figure>
                  ))}
                </div>
              </section>
            )}
          </div>

          <aside className="grid content-start gap-5">
            <section className="rounded-2xl border border-(--line) bg-(--surface) p-5">
              <dl className="grid grid-cols-3 gap-2 text-center">
                <div><dt className="text-[11.5px] text-(--text-subtle)">Sessions</dt><dd className="font-heading text-2xl font-bold">{profile.stats.sessions}</dd></div>
                <div><dt className="text-[11.5px] text-(--text-subtle)">Rating</dt><dd className="font-heading text-2xl font-bold">{profile.stats.reviews ? profile.stats.rating.toFixed(1) : "–"}</dd></div>
                <div><dt className="text-[11.5px] text-(--text-subtle)">Trust</dt><dd className="font-heading text-2xl font-bold">{profile.stats.trust}</dd></div>
              </dl>
              <p className="mt-3 flex items-center gap-1.5 text-xs text-(--text-subtle)"><ShieldCheck size={13} /> From real sessions and reviews on Skill-Verse.</p>
            </section>

            {profile.teaches.length > 0 && (
              <section className="rounded-2xl border border-(--line) bg-(--surface) p-5">
                <h2 className="flex items-center gap-1.5 text-sm font-bold"><Sparkles className="text-(--primary-text)" size={15} /> Can teach</h2>
                <ul className="mt-3 grid gap-2">
                  {profile.teaches.map((skill) => (
                    <li className="flex items-center justify-between gap-2 text-[14px]" key={skill.name}>
                      <span className="font-semibold">{skill.name}</span>
                      <span className="text-xs text-(--text-subtle)">{labelFor(SKILL_LEVELS, skill.level)}</span>
                    </li>
                  ))}
                </ul>
                {profile.learns.length > 0 && <p className="mt-4 border-t border-(--line) pt-3 text-[13px] text-(--text-muted)">Learning next: {profile.learns.join(", ")}</p>}
              </section>
            )}

            {profile.links.length > 0 && (
              <section className="rounded-2xl border border-(--line) bg-(--surface) p-5">
                <h2 className="flex items-center gap-1.5 text-sm font-bold"><Link2 size={15} /> Elsewhere</h2>
                <ul className="mt-3 grid gap-1">
                  {profile.links.map((link) => (
                    <li key={link.url}>
                      <a className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-[14px] transition-colors duration-150 hover:bg-(--surface-2)" href={link.url} rel="noopener noreferrer nofollow me" target="_blank">
                        <span className="font-semibold">{link.label || LINK_LABELS[linkKind(link.url)]}</span>
                        <span className="flex min-w-0 items-center gap-1 text-xs text-(--text-subtle)"><span className="truncate">{host(link.url)}</span> <ArrowUpRight className="shrink-0" size={13} /></span>
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <section className="rounded-2xl bg-(--primary-solid) p-5 text-(--on-primary)">
              <p className="font-heading text-lg leading-snug font-bold">Want to learn from {first}?</p>
              <p className="mt-1 text-[14px] opacity-85">Join Skill-Verse for free and send a swap request.</p>
              <Button asChild className="mt-4 w-full rounded-full" variant="secondary"><Link href="/signup">Join and swap <ArrowRight size={15} /></Link></Button>
            </section>
          </aside>
        </div>
      </main>
    </div>
  );
}
