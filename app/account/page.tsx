"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Bell, BookOpen, Check, Loader2, LockKeyhole, Save, UserRound } from "lucide-react";
import { toast } from "sonner";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { createClient } from "@/lib/client";
import "./account.css";

type AccountSection = "profile" | "security" | "notifications";

export default function AccountPage() {
    const router = useRouter();
    const client = createClient();
    const [section, setSection] = useState<AccountSection>("profile");
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [email, setEmail] = useState("");
    const [displayName, setDisplayName] = useState("");
    const [username, setUsername] = useState("");
    const [bio, setBio] = useState("");

    useEffect(() => {
        let active = true;
        async function loadAccount() {
            const { data: { user } } = await client.auth.getUser();
            if (!user) {
                router.replace("/login");
                return;
            }
            const { data: profile } = await client.from("profiles")
                .select("display_name, username, bio")
                .eq("id", user.id)
                .maybeSingle();
            if (!active) return;
            setEmail(user.email ?? "");
            setDisplayName(profile?.display_name ?? user.user_metadata?.display_name ?? "");
            setUsername(profile?.username ?? user.user_metadata?.username ?? "");
            setBio(profile?.bio ?? "");
            setLoading(false);
        }
        void loadAccount();
        return () => { active = false; };
    }, [client, router]);

    async function saveProfile() {
        setSaving(true);
        const { data: { user } } = await client.auth.getUser();
        if (!user) {
            setSaving(false);
            router.replace("/login");
            return;
        }
        const { error } = await client.from("profiles").update({
            display_name: displayName.trim(),
            username: username.trim(),
            bio: bio.trim() || null,
        }).eq("id", user.id);
        setSaving(false);
        if (error) {
            toast.error(error.code === "23505" ? "That username is already taken." : error.message);
            return;
        }
        await client.auth.updateUser({ data: { display_name: displayName.trim(), username: username.trim() } });
        toast.success("Profile changes saved.");
    }

    if (loading) {
        return <main className="account-page-loading"><Loader2 className="animate-spin" size={28} /></main>;
    }

    return (
        <main className="account-page">
            <header className="account-page-header">
                <Link href="/" className="account-brand"><span><BookOpen size={18} /></span><strong>Skill<span>Verse</span></strong></Link>
                <div><Link href="/skill-swap" className="account-back-link"><ArrowLeft size={15} /> <span>Back to dashboard</span></Link><ThemeToggle /></div>
            </header>
            <div className="account-page-inner">
                <div className="account-page-intro"><span>ACCOUNT SETTINGS</span><h1>Manage your account</h1><p>Keep your public identity, sign-in details, and preferences up to date.</p></div>
                <div className="account-layout">
                    <aside className="account-settings-nav">
                        <button className={section === "profile" ? "active" : ""} onClick={() => setSection("profile")}><UserRound size={17} /><span><strong>Profile details</strong><small>Name, username and photo</small></span></button>
                        <button className={section === "security" ? "active" : ""} onClick={() => setSection("security")}><LockKeyhole size={17} /><span><strong>Login &amp; security</strong><small>Email and password</small></span></button>
                        <button className={section === "notifications" ? "active" : ""} onClick={() => setSection("notifications")}><Bell size={17} /><span><strong>Notifications</strong><small>Email and in-app alerts</small></span></button>
                    </aside>
                    <section className="account-settings-card">
                        {section === "profile" && <><header><div><h2>Profile details</h2><p>This information appears across Skill-Verse.</p></div><b>Public profile</b></header><div className="account-form-grid"><label>Display name<input value={displayName} onChange={(event) => setDisplayName(event.target.value)} /></label><label>Username<div className="username-control"><i>@</i><input pattern="[A-Za-z0-9._]{3,30}" value={username} onChange={(event) => setUsername(event.target.value)} /></div><small>Letters, numbers, periods, and underscores only.</small></label></div><label className="account-wide-field">Bio<textarea value={bio} onChange={(event) => setBio(event.target.value)} placeholder="Share a short introduction" /><small>Help learning partners understand your interests and goals.</small></label><div className="account-save-row"><span><Check size={14} /> Changes are saved securely</span><button onClick={() => void saveProfile()} disabled={saving}>{saving ? <Loader2 className="animate-spin" size={15} /> : <Save size={15} />} Save changes</button></div></>}
                        {section === "security" && <><header><div><h2>Login &amp; security</h2><p>Manage how you access and protect your account.</p></div><b>Protected</b></header><div className="security-setting"><span><Bell size={17} /></span><div><strong>Email address</strong><small>{email} · Verified</small></div><button onClick={() => toast.info("Email changes are coming soon.")}>Change email</button></div><div className="security-setting"><span><LockKeyhole size={17} /></span><div><strong>Password</strong><small>Your password is protected by Supabase authentication.</small></div><button onClick={() => toast.info("Password changes are coming soon.")}>Change password</button></div></>}
                        {section === "notifications" && <><header><div><h2>Notification preferences</h2><p>Choose the updates you want to receive.</p></div></header>{["Swap requests", "Session reminders", "Learning recommendations"].map((item) => <div className="notification-setting" key={item}><div><strong>{item}</strong><small>Receive updates in your dashboard.</small></div><button onClick={() => toast.info("Notification preferences are coming soon.")}><i /></button></div>)}</>}
                    </section>
                </div>
            </div>
        </main>
    );
}
