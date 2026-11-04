"use client";

import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import Image from "next/image";
import { ArrowLeft, Bell, BookOpen, ChevronRight, Clock3, Moon, Palette, Settings, UserRound, X } from "lucide-react";
import { useTheme } from "next-themes";
import { ThemeSelect } from "@/components/shared/theme-select";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { createClient } from "@/lib/client";
import "./dashboard.css";

type DashboardUser = {
    name: string;
    email: string;
    initials: string;
    avatarUrl: string | null;
    profileComplete: boolean;
};

type IconName = "arrow" | "bell" | "calendar" | "check" | "clock" | "message" | "plus" | "search" | "star" | "users" | "video";

function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
    const paths: Record<IconName, ReactNode> = {
        arrow: <><path d="M5 12h14" /><path d="m13 6 6 6-6 6" /></>,
        bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" /><path d="M10 21h4" /></>,
        calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" /></>,
        check: <path d="m5 12 4 4L19 6" />,
        clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
        message: <path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4v8Z" />,
        plus: <path d="M12 5v14M5 12h14" />,
        search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
        star: <path d="m12 2 3 6 6.5 1-4.8 4.6 1.2 6.4-5.9-3-5.9 3 1.2-6.4L2.5 9 9 8l3-6Z" />,
        users: <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.9" /></>,
        video: <><rect x="3" y="6" width="13" height="12" rx="2" /><path d="m16 10 5-3v10l-5-3" /></>,
    };

    return (
        <svg aria-hidden="true" fill="none" height={size} viewBox="0 0 24 24" width={size} stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8">
            {paths[name]}
        </svg>
    );
}

function Avatar({ initials, avatarUrl, tone, online = false }: { initials: string; avatarUrl?: string | null; tone: string; online?: boolean }) {
    return <span className={`dashboard-avatar ${tone}`}>{avatarUrl ? <Image src={avatarUrl} alt="" fill sizes="56px" unoptimized /> : initials}{online && <i />}</span>;
}

const matches = [
    { initials: "SK", name: "Sara Khan", tone: "peach", match: 98, teach: "Python", learn: "React", rating: "4.9", sessions: 18, availability: "Today, 6 PM" },
    { initials: "HA", name: "Hassan Ali", tone: "violet", match: 94, teach: "Machine Learning", learn: "UI Design", rating: "4.8", sessions: 12, availability: "Tomorrow" },
    { initials: "MN", name: "Mahnoor Noor", tone: "mint", match: 87, teach: "Figma", learn: "JavaScript", rating: "4.7", sessions: 9, availability: "Weekend" },
];

export function DashboardClient({ user }: { user: DashboardUser }) {
    const router = useRouter();
    const { resolvedTheme, setTheme } = useTheme();
    const [menuOpen, setMenuOpen] = useState(false);
    const themeMounted = useSyncExternalStore(
        () => () => {},
        () => true,
        () => false,
    );

    useEffect(() => {
        document.body.classList.toggle("account-drawer-open", menuOpen);
        return () => document.body.classList.remove("account-drawer-open");
    }, [menuOpen]);

    function comingSoon(message: string) {
        toast.info(message);
    }

    async function signOut() {
        await createClient().auth.signOut();
        router.push("/login");
    }

    return (
        <div className="peer-shell user-dashboard">
            <header className="peer-header">
                <Link className="peer-brand" href="/" aria-label="Skill-Verse home">
                    <span>SV</span>
                    <strong>Skill<span>Verse</span></strong>
                </Link>
                <nav aria-label="Dashboard navigation">
                    <a className="active" href="#dashboard">Dashboard</a>
                    <button onClick={() => comingSoon("Discover matches is coming soon.")}>Discover</button>
                    <button onClick={() => comingSoon("Your swaps are coming soon.")}>My swaps</button>
                    <Link href="/skill-swap/offers">My offers</Link>
                    <button onClick={() => comingSoon("Messages are coming soon.")}>Messages</button>
                </nav>
                <div className="peer-account">
                    <ThemeToggle />
                    <button className="peer-notification" aria-label="Notifications" onClick={() => comingSoon("Notifications are coming soon.")}>
                        <Icon name="bell" size={19} /><i />
                    </button>
                    <button className="peer-account-avatar" aria-expanded={menuOpen} aria-label="Open account menu" onClick={() => setMenuOpen(true)}>
                        {user.avatarUrl ? <Image src={user.avatarUrl} alt="" fill sizes="34px" unoptimized /> : user.initials}
                    </button>
                </div>
            </header>
            {menuOpen && (
                <button className="dashboard-drawer-backdrop" aria-label="Close account panel" onClick={() => setMenuOpen(false)} />
            )}
            <aside className={`dashboard-account-drawer ${menuOpen ? "is-open" : ""}`} aria-hidden={!menuOpen}>
                <header>
                    <strong>Account</strong>
                    <button aria-label="Close account panel" onClick={() => setMenuOpen(false)}><X size={20} /></button>
                </header>
                <div className="drawer-user-card">
                    <span className="drawer-avatar">{user.avatarUrl ? <Image src={user.avatarUrl} alt="" fill sizes="64px" unoptimized /> : user.initials}</span>
                    <div>
                        <strong>{user.name}</strong>
                        <small>@{user.name.toLowerCase().replace(/\s+/g, "")}</small>
                        <em>92 Trust Score</em>
                    </div>
                </div>
                {!user.profileComplete && (
                    <Link className="profile-progress-link" href="/profile/complete" onClick={() => setMenuOpen(false)}>
                        <span><UserRound size={19} /></span>
                        <p><strong>Complete your profile</strong><small>Finish your skills and bio to unlock better matches.</small><i><b /></i></p>
                        <em>70%</em>
                    </Link>
                )}
                <nav className="drawer-account-nav">
                    <span>YOUR ACCOUNT</span>
                    <button onClick={() => router.push("/account")}><i><Settings size={17} /></i><p><strong>Account details</strong><small>Email, password, photo and preferences</small></p><ChevronRight size={17} /></button>
                    <button onClick={() => router.push("/skill-swap/offers")}><i><BookOpen size={17} /></i><p><strong>Manage skill offers</strong><small>Create, edit, and control what you teach</small></p><ChevronRight size={17} /></button>
                    <button onClick={() => comingSoon("Learning history is coming soon.")}><i><Clock3 size={17} /></i><p><strong>Learning history</strong><small>Sessions, reviews and progress</small></p><ChevronRight size={17} /></button>
                    <button onClick={() => comingSoon("Notification settings are coming soon.")}><i><Bell size={17} /></i><p><strong>Notification settings</strong><small>Choose what reaches you</small></p><ChevronRight size={17} /></button>
                </nav>
                <div className="drawer-theme-row">
                    <span><Moon size={18} /><p><strong>Appearance</strong><small>{themeMounted && resolvedTheme === "dark" ? "Dark mode" : "Light mode"}</small></p></span>
                    <button aria-label="Toggle appearance" onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}><i /></button>
                </div>
                <div className="drawer-theme-row drawer-colour-row">
                    <span><Palette size={18} /><p><strong>Colour theme</strong><small>Saved to your account</small></p></span>
                    <ThemeSelect />
                </div>
                <footer>
                    <button onClick={() => void signOut()}><ArrowLeft size={17} /> Sign out</button>
                    <small>Skill-Verse · v1.0</small>
                </footer>
            </aside>

            <main className="peer-main member-dashboard" id="dashboard">
                <header className="dashboard-welcome-row">
                    <div>
                        <span>MONDAY, 24 MARCH</span>
                        <h1>Good morning, {user.name.split(" ")[0]}.</h1>
                        <p>Your learning network has new activity. Here is your day at a glance.</p>
                    </div>
                    <div>
                        <button className="dashboard-secondary-action" onClick={() => comingSoon("Updates are coming soon.")}><Icon name="bell" /> Updates <b>3</b></button>
                        <button className="dashboard-primary-action" onClick={() => comingSoon("Finding a match is coming soon.")}><Icon name="search" /> Find a match</button>
                    </div>
                </header>

                <div className="dashboard-focus-grid">
                    <article className="focus-session-card">
                        <div className="focus-card-top"><span><i /> UP NEXT</span><b>Today · 4:00 PM</b></div>
                        <div className="focus-session-person"><Avatar initials="SK" tone="peach" online /><div><small>PYTHON ↔ REACT</small><h2>Python functions with Sara</h2><p>Session 2 of 4 · 45 minutes</p></div></div>
                        <div className="focus-goals"><span className="done"><Icon name="check" size={13} /> Syntax review</span><span><Icon name="clock" size={13} /> Functions &amp; parameters</span><span>+2 goals</span></div>
                        <footer><div><small>ROOM OPENS IN</small><strong>01:24:18</strong></div><button onClick={() => comingSoon("Chat is coming soon.")}><Icon name="message" /> Message</button><button className="join" onClick={() => comingSoon("Video rooms are coming soon.")}><Icon name="video" /> Join room</button></footer>
                    </article>
                    <article className="momentum-card">
                        <header><div><span><Icon name="star" /></span><p><small>YOUR MOMENTUM</small><strong>Strong week</strong></p></div><b>+12%</b></header>
                        <div className="momentum-score"><strong>3.2</strong><span>of 4 focused hours</span></div>
                        <div className="momentum-bar"><i /></div>
                        <div className="momentum-meta"><span><b>3</b> week streak</span><span><b>2</b> goals left</span></div>
                        <button onClick={() => comingSoon("Progress reports are coming soon.")}>View progress report <Icon name="arrow" size={14} /></button>
                    </article>
                </div>

                <div className="dashboard-snapshot">
                    {[
                        ["violet", "users", "3 swap requests", "2 are full matches", "Review"],
                        ["coral", "message", "2 unread messages", "Latest from Hassan", "Open"],
                        ["mint", "calendar", "1 needs scheduling", "Figma ↔ JavaScript", "Schedule"],
                        ["amber", "star", "92 Trust Score", "Up 4 points this month", "Details"],
                    ].map(([tone, icon, title, detail, action]) => (
                        <button key={title} onClick={() => comingSoon(`${action} is coming soon.`)}>
                            <span className={tone}><Icon name={icon as IconName} /></span><p><strong>{title}</strong><small>{detail}</small></p><b>{action}</b>
                        </button>
                    ))}
                </div>

                <div className="dashboard-section-title"><div><span>RECOMMENDED FOR YOU</span><h2>High-fit learning partners</h2><p>Mutual skill matches ranked by goals, availability, and community trust.</p></div><button onClick={() => comingSoon("All matches are coming soon.")}>See all matches <Icon name="arrow" size={15} /></button></div>
                <div className="dashboard-match-grid">
                    {matches.map((match) => (
                        <article className="dashboard-match-card" key={match.name}>
                            <header><Avatar initials={match.initials} tone={match.tone} online /><div><h3>{match.name}</h3><span><Icon name="check" size={11} /> Identity verified</span></div><strong>{match.match}%</strong></header>
                            <div className="match-skill-flow"><div><small>YOU LEARN</small><b>{match.teach}</b></div><i>↔</i><div><small>YOU SHARE</small><b>{match.learn}</b></div></div>
                            <div className="match-card-meta"><span><Icon name="star" size={13} /> {match.rating}</span><span>{match.sessions} sessions</span><span><Icon name="clock" size={13} /> {match.availability}</span></div>
                            <footer><button onClick={() => comingSoon("Peer profiles are coming soon.")}>View profile</button><button className="connect" onClick={() => comingSoon("Starting a swap is coming soon.")}>Start swap <Icon name="arrow" size={14} /></button></footer>
                        </article>
                    ))}
                </div>

                <div className="dashboard-lower-grid">
                    <section className="dashboard-activity-card"><header><div><span>RECENT ACTIVITY</span><h2>Your learning timeline</h2></div><button onClick={() => comingSoon("Activity history is coming soon.")}>See all</button></header>
                        <div><span className="activity-icon green"><Icon name="check" /></span><p><strong>Session completed with Hassan</strong><small>UI hierarchy and responsive layout · 45 min</small></p><time>2h</time></div>
                        <div><span className="activity-icon violet"><Icon name="message" /></span><p><strong>Sara shared a learning resource</strong><small>Python functions practice worksheet</small></p><time>Yesterday</time></div>
                        <div><span className="activity-icon amber"><Icon name="star" /></span><p><strong>You received a 5-star review</strong><small>“Clear explanations and practical examples.”</small></p><time>Mon</time></div>
                    </section>
                    <aside className="dashboard-skill-card"><header><span>YOUR SKILL PROFILE</span><button onClick={() => router.push("/profile/complete")}>Edit</button></header><h2>Ready for better matches?</h2><p>Add one more learning goal to widen your network.</p><div><small>YOU CAN SHARE</small><span><b>React</b><b>UI Design</b></span></div><div><small>YOU WANT TO LEARN</small><span><b>Python</b><b>Machine Learning</b></span></div><button className="add-goal" onClick={() => router.push("/profile/complete")}><Icon name="plus" /> Add a learning goal</button></aside>
                </div>
            </main>
        </div>
    );
}
