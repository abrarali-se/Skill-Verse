"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
    Bell, BookOpen, Check, ChevronLeft, ChevronRight, Eye, Edit3,
    MoreHorizontal, Pause, Plus, Search, Star, Trash2, UserRound, X
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import "./offers.css";

type OfferStatus = "Active" | "Paused" | "Draft";
type Visibility = "Public" | "Matches only" | "Private";
type Accent = "mint" | "violet" | "coral";
type Offer = {
    id: number;
    skill: string;
    description: string;
    status: OfferStatus;
    visibility: Visibility;
    level: string;
    experience: string;
    views: number;
    saves: number;
    matches: number;
    updated: string;
    accent: Accent;
    goals: string[];
    days: string[];
    times: string[];
    format: string;
    duration: string;
};

const seedOffers: Offer[] = [
    { id: 1, skill: "React", description: "Practical React fundamentals, components, props, state, and reusable interface patterns.", status: "Active", visibility: "Public", level: "Intermediate", experience: "2–3 years", views: 84, saves: 12, matches: 7, updated: "Updated today", accent: "mint", goals: ["Understand components and props", "Build confidence using state", "Complete a small interface together"], days: ["Thu", "Fri", "Sat"], times: ["Afternoon", "Evening"], format: "Project-based", duration: "45 minutes" },
    { id: 2, skill: "UI Design", description: "Visual hierarchy, interface critique, Figma workflows, and accessible product design.", status: "Paused", visibility: "Matches only", level: "Advanced", experience: "4+ years", views: 46, saves: 8, matches: 4, updated: "Paused 2 days ago", accent: "violet", goals: ["Improve visual hierarchy", "Practice Figma workflows", "Review an existing interface"], days: ["Tue", "Wed"], times: ["Evening"], format: "Review & feedback", duration: "60 minutes" },
    { id: 3, skill: "JavaScript", description: "A beginner-friendly path through core JavaScript using small browser projects.", status: "Draft", visibility: "Private", level: "Intermediate", experience: "2–3 years", views: 0, saves: 0, matches: 0, updated: "Edited yesterday", accent: "coral", goals: ["Learn core syntax", "Build a small browser project"], days: ["Sat", "Sun"], times: ["Morning"], format: "Guided lessons", duration: "30 minutes" },
];

const skills = ["React", "UI Design", "Figma", "JavaScript", "Python"];
const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const times = ["Morning", "Afternoon", "Evening"];
const offerStats: Array<{ tone: string; icon: LucideIcon; value: string | number; label: string; note: string }> = [
    { tone: "mint", icon: BookOpen, value: 3, label: "Total skill offers", note: "2 live" },
    { tone: "violet", icon: Eye, value: "130", label: "Offer views this month", note: "+18%" },
    { tone: "coral", icon: UserRound, value: "11", label: "Relevant learners found", note: "7 new" },
    { tone: "amber", icon: Star, value: "4.9", label: "Teaching rating", note: "Excellent" },
];

function IconButton({ label, children, onClick }: { label: string; children: React.ReactNode; onClick?: () => void }) {
    return <button className="offers-icon-button" aria-label={label} onClick={onClick}>{children}</button>;
}

function OfferEditor({ offer, onBack, onSave }: { offer: Offer | null; onBack: () => void; onSave: (offer: Offer) => void }) {
    const [step, setStep] = useState(1);
    const [draft, setDraft] = useState<Offer>(() => offer ?? {
        id: Date.now(), skill: "React", description: "I help learners understand React through small, practical interfaces. We will work from component thinking to props, state, and reusable patterns.",
        status: "Draft", visibility: "Private", level: "Intermediate", experience: "2–3 years", views: 0, saves: 0, matches: 0,
        updated: "Draft saved just now", accent: "mint", goals: ["Understand components and props", "Build confidence using state", "Complete a small interface together"],
        days: ["Thu", "Fri", "Sat"], times: ["Afternoon", "Evening"], format: "Project-based", duration: "45 minutes",
    });
    const update = (values: Partial<Offer>) => setDraft((current) => ({ ...current, ...values }));
    const toggle = (key: "days" | "times", value: string) => update({ [key]: draft[key].includes(value) ? draft[key].filter((item) => item !== value) : [...draft[key], value] });
    const save = (status: OfferStatus) => {
        onSave({ ...draft, status, visibility: status === "Draft" ? draft.visibility : draft.visibility === "Private" ? "Public" : draft.visibility, updated: status === "Draft" ? "Draft saved just now" : "Published just now" });
        toast.success(status === "Draft" ? "Your offer was saved as a private draft." : "Your skill offer is live.");
    };

    return <main className="offers-studio">
        <header className="studio-header">
            <button className="offers-back" onClick={onBack}><ChevronLeft size={17} /> Back to my offers</button>
            <div><span>SKILL OFFER STUDIO</span><b>Draft saved just now</b></div>
            <button className="studio-save" onClick={() => save("Draft")}>Save draft</button>
        </header>
        <div className="studio-shell">
            <aside className="studio-stepper">
                <span>CREATE AN OFFER</span><h1>Share what you know.</h1><p>Build a clear skill offer learners can understand and trust.</p>
                <nav aria-label="Offer creation steps">{[["Skill basics", "What you can teach"], ["Learning goals", "What learners achieve"], ["Availability", "When and how you teach"], ["Review & publish", "Check the final post"]].map((item, index) =>
                    <button key={item[0]} className={`${step === index + 1 ? "active" : ""} ${step > index + 1 ? "complete" : ""}`} onClick={() => setStep(index + 1)}>
                        <b>{step > index + 1 ? <Check size={13} /> : index + 1}</b><span><strong>{item[0]}</strong><small>{item[1]}</small></span>
                    </button>)}</nav>
                <div className="quality-tip"><span>✦</span><p><strong>Your offer quality is strong</strong><small>Clear goals can improve relevant matches by 2.4×.</small></p></div>
            </aside>
            <section className="studio-form">
                {step === 1 && <div className="offer-form-section"><div className="offer-form-heading"><span>STEP 1 OF 4</span><h2>What skill can you share?</h2><p>Start with one focused skill. You can create more offers later.</p></div>
                    <label className="offer-field"><span>Skill tag <b>Required</b></span><div className="offer-search-field"><Search size={17} /><input value={draft.skill} placeholder="Search or type a skill" onChange={(e) => update({ skill: e.target.value })} /></div><small>Choose a predefined skill or enter your own.</small></label>
                    <div className="offer-suggestions">{skills.map((item) => <button className={draft.skill === item ? "active" : ""} key={item} onClick={() => update({ skill: item })}>{item}</button>)}</div>
                    <div className="offer-field-grid"><label className="offer-field"><span>Your experience level</span><select value={draft.level} onChange={(e) => update({ level: e.target.value })}><option>Beginner</option><option>Intermediate</option><option>Advanced</option><option>Expert</option></select></label><label className="offer-field"><span>Experience</span><select value={draft.experience} onChange={(e) => update({ experience: e.target.value })}><option>Less than 1 year</option><option>1–2 years</option><option>2–3 years</option><option>4+ years</option></select></label></div>
                    <label className="offer-field"><span>Offer description</span><textarea value={draft.description} maxLength={500} onChange={(e) => update({ description: e.target.value })} /><small>{draft.description.length} / 500 characters</small></label>
                </div>}
                {step === 2 && <div className="offer-form-section"><div className="offer-form-heading"><span>STEP 2 OF 4</span><h2>Set clear learning goals.</h2><p>Tell learners exactly what they can achieve with your help.</p></div>
                    <div className="offer-goal-list">{draft.goals.map((goal, index) => <label key={`${index}-${goal}`}><b>{index + 1}</b><input value={goal} onChange={(e) => update({ goals: draft.goals.map((item, i) => i === index ? e.target.value : item) })} /><span>◎</span></label>)}</div>
                    <button className="add-goal" onClick={() => update({ goals: [...draft.goals, ""] })}><Plus size={15} /> Add another goal</button>
                    <div className="offer-field"><span>Teaching approach</span><div className="choice-grid">{[["Project-based", "Build something useful together"], ["Guided lessons", "Structured concepts and exercises"], ["Review & feedback", "Improve existing learner work"]].map(([value, detail]) => <button key={value} className={draft.format === value ? "active" : ""} onClick={() => update({ format: value })}><strong>{value}</strong><small>{detail}</small></button>)}</div></div>
                    <label className="offer-field"><span>Session duration</span><select value={draft.duration} onChange={(e) => update({ duration: e.target.value })}><option>30 minutes</option><option>45 minutes</option><option>60 minutes</option><option>90 minutes</option></select></label>
                </div>}
                {step === 3 && <div className="offer-form-section"><div className="offer-form-heading"><span>STEP 3 OF 4</span><h2>When can you teach?</h2><p>Choose times that feel realistic. You can update these later.</p></div>
                    <div className="offer-field"><span>Available days</span><div className="day-grid">{days.map((day) => <button key={day} className={draft.days.includes(day) ? "active" : ""} onClick={() => toggle("days", day)}>{day}</button>)}</div></div>
                    <div className="offer-field"><span>Times that work for you</span><div className="time-grid">{times.map((time) => <button key={time} className={draft.times.includes(time) ? "active" : ""} onClick={() => toggle("times", time)}>{time}</button>)}</div></div>
                    <div className="offer-field"><span>Who should see this offer?</span><div className="visibility-grid">{(["Public", "Matches only", "Private"] as Visibility[]).map((value) => <button key={value} className={draft.visibility === value ? "active" : ""} onClick={() => update({ visibility: value })}><strong>{value}</strong><small>{value === "Public" ? "Anyone can discover this offer." : value === "Matches only" ? "Only relevant learners can find it." : "Keep it private while you prepare."}</small></button>)}</div></div>
                </div>}
                {step === 4 && <div className="offer-form-section"><div className="offer-form-heading"><span>STEP 4 OF 4</span><h2>Review your offer.</h2><p>Make sure learners have everything they need to decide.</p></div>
                    <article className={`offer-preview-card ${draft.accent}`}><header><span>I CAN TEACH</span><b>{draft.visibility}</b></header><h2>{draft.skill || "Your skill"}</h2><p>{draft.description}</p><div className="preview-meta"><span>{draft.level} · {draft.experience}</span><span>{draft.duration}</span><span>{draft.format}</span></div><h3>What learners can achieve</h3><ul>{draft.goals.filter(Boolean).map((goal) => <li key={goal}><Check size={14} /> {goal}</li>)}</ul><footer><span><strong>{draft.days.join(", ") || "Choose days"}</strong><small>{draft.times.join(", ") || "Choose times"}</small></span><b>{draft.visibility}</b></footer></article>
                    <div className="quality-check"><Check size={18} /><div><strong>Offer quality is strong</strong><small>Clear description, goals, and availability are ready to publish.</small></div></div>
                </div>}
                <footer className="studio-actions"><button className="secondary" disabled={step === 1} onClick={() => setStep((value) => value - 1)}><ChevronLeft size={16} /> Back</button><span>Step {step} of 4</span>{step < 4 ? <button className="primary" onClick={() => setStep((value) => value + 1)}>Continue <ChevronRight size={16} /></button> : <button className="primary" onClick={() => save("Active")}><Check size={16} /> Publish offer</button>}</footer>
            </section>
        </div>
    </main>;
}

export function OffersClient({ user }: { user: { name: string; initials: string } }) {
    const router = useRouter();
    const [offers, setOffers] = useState(seedOffers);
    const [view, setView] = useState<"manage" | "studio">("manage");
    const [editing, setEditing] = useState<Offer | null>(null);
    const [filter, setFilter] = useState<"All" | OfferStatus>("All");
    const [search, setSearch] = useState("");
    const [menuId, setMenuId] = useState<number | null>(null);
    const [deleteOffer, setDeleteOffer] = useState<Offer | null>(null);
    const visible = useMemo(() => offers.filter((offer) => (filter === "All" || offer.status === filter) && `${offer.skill} ${offer.description}`.toLowerCase().includes(search.toLowerCase())), [offers, filter, search]);
    const saveOffer = (offer: Offer) => { setOffers((current) => current.some((item) => item.id === offer.id) ? current.map((item) => item.id === offer.id ? offer : item) : [...current, offer]); setView("manage"); setEditing(null); };
    const changeStatus = (offer: Offer, status: OfferStatus) => { setOffers((current) => current.map((item) => item.id === offer.id ? { ...item, status, updated: status === "Active" ? "Published just now" : `${status} just now` } : item)); setMenuId(null); toast.success(`${offer.skill} is ${status.toLowerCase()}.`); };

    if (view === "studio") return <OfferEditor offer={editing} onBack={() => { setView("manage"); setEditing(null); }} onSave={saveOffer} />;

    return <div className="offers-shell">
        <header className="offers-header"><Link className="offers-brand" href="/skill-swap"><span>SV</span><strong>Skill<span>Verse</span></strong></Link><nav><Link href="/skill-swap">Dashboard</Link><button>Discover</button><button>My swaps</button><Link className="active" href="/skill-swap/offers">My offers</Link><button>Messages</button></nav><div className="offers-header-actions"><ThemeToggle /><IconButton label="Notifications"><Bell size={18} /></IconButton><button className="offers-profile" onClick={() => router.push("/account")}><b>{user.initials}</b><span><strong>{user.name}</strong><small>Member</small></span></button></div></header>
        <main className="offers-page"><header className="offers-heading"><div><span>MY SKILL OFFERS</span><h1>Manage what you share.</h1><p>Create, improve, pause, and control every skill offer from one place.</p></div><button className="primary-action" onClick={() => { setEditing(null); setView("studio"); }}><Plus size={17} /> Create new offer</button></header>
            <section className="offer-overview">{offerStats.map(({ tone, icon: Graphic, value, label, note }, index) => <article key={label}><span className={`stat-icon ${tone}`}><Graphic size={18} /></span><p><strong>{index === 0 ? offers.length : value}</strong><small>{label}</small></p><b>{index === 0 ? `${offers.filter((offer) => offer.status === "Active").length} live` : note}</b></article>)}</section>
            <section className="offers-command-card"><div className="offers-toolbar"><div className="offers-tabs">{(["All", "Active", "Paused", "Draft"] as const).map((item) => <button className={filter === item ? "active" : ""} key={item} onClick={() => setFilter(item)}>{item}<b>{item === "All" ? offers.length : offers.filter((offer) => offer.status === item).length}</b></button>)}</div><label className="offers-search"><Search size={16} /><input value={search} placeholder="Search your offers" onChange={(e) => setSearch(e.target.value)} /></label></div>
                <div className="offer-list">{visible.map((offer) => <article className={`managed-offer ${offer.accent}`} key={offer.id}><div className="offer-accent"><BookOpen size={19} /></div><div className="managed-copy"><div><span>I CAN TEACH</span><b className={offer.status.toLowerCase()}>{offer.status}</b></div><h2>{offer.skill}</h2><p>{offer.description}</p><div className="offer-tags"><span>{offer.level}</span><span><Eye size={12} /> {offer.visibility}</span><span>{offer.updated}</span></div></div><div className="offer-performance"><div><span><strong>{offer.views}</strong><small>Views</small></span><span><strong>{offer.saves}</strong><small>Saves</small></span><span><strong>{offer.matches}</strong><small>Matches</small></span></div><i><em style={{ width: `${Math.min(offer.views, 84) / 84 * 100}%` }} /></i><small>{offer.status === "Active" ? "Healthy discoverability" : offer.status === "Paused" ? "Hidden from new learners" : "Not published yet"}</small></div><footer><button onClick={() => { setEditing(offer); setView("studio"); }}><Edit3 size={15} /> Edit</button><button onClick={() => changeStatus(offer, offer.status === "Active" ? "Paused" : "Active")}><Pause size={15} />{offer.status === "Active" ? "Pause" : offer.status === "Draft" ? "Publish" : "Resume"}</button><div className="offer-menu"><IconButton label="Offer actions" onClick={() => setMenuId(menuId === offer.id ? null : offer.id)}><MoreHorizontal size={17} /></IconButton>{menuId === offer.id && <div className="offer-popover"><button onClick={() => { setEditing(offer); setView("studio"); setMenuId(null); }}><Edit3 size={15} /> Edit offer</button><button onClick={() => changeStatus(offer, offer.status === "Active" ? "Paused" : "Active")}><Pause size={15} /> {offer.status === "Active" ? "Pause offer" : "Make active"}</button><button className="danger" onClick={() => { setDeleteOffer(offer); setMenuId(null); }}><Trash2 size={15} /> Delete offer</button></div>}</div></footer></article>)}</div>
            </section>
            <section className="recent-changes"><div><span>OFFER ACTIVITY</span><h2>Recent changes</h2><p>Keep track of how your offers are showing up.</p></div><div className="change-items"><div><Check size={16} /><p><strong>React offer published</strong><small>Updated today · Visible to the community</small></p></div><div><Pause size={16} /><p><strong>UI Design offer paused</strong><small>2 days ago · History and matches preserved</small></p></div></div></section>
        </main>
        {deleteOffer && <div className="dialog-backdrop"><div className="delete-dialog"><button className="dialog-close" onClick={() => setDeleteOffer(null)}><X size={18} /></button><span className="delete-icon"><Trash2 size={20} /></span><h2>Delete this offer?</h2><p><strong>{deleteOffer.skill}</strong> will be removed from your active offers. Your past swap history and reviews will stay safe.</p><div><button className="secondary" onClick={() => setDeleteOffer(null)}>Keep offer</button><button className="danger-action" onClick={() => { setOffers((current) => current.filter((item) => item.id !== deleteOffer.id)); setDeleteOffer(null); toast.success("Offer deleted. Its history is preserved."); }}>Delete offer</button></div></div></div>}
    </div>;
}
