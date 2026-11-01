"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Brand } from "@/components/shared/brand";
import { createClient } from "@/lib/client";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { Loader2 } from "lucide-react";

interface AdminLoginProps {
    onAuthenticate: () => void;
}

export function AdminLogin({ onAuthenticate }: AdminLoginProps) {
    const router = useRouter();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (loading) return;
        setLoading(true);
        setError("");
        const supabase = createClient();
        const { error: signInError } = await supabase.auth.signInWithPassword({
            email: email.trim(),
            password,
        });

        if (signInError) {
            setLoading(false);
            setError(signInError.message);
            return;
        }

        const sessionResponse = await fetch("/api/admin/session", {
            cache: "no-store",
        });
        if (!sessionResponse.ok) {
            await supabase.auth.signOut();
            setLoading(false);
            setError("Administrator access is required.");
            return;
        }

        setError("");
        onAuthenticate();
        router.refresh();
    }

    return (
        <main className="admin-login-shell">
            <div className="admin-login-theme">
                <ThemeToggle />
            </div>
            <section className="admin-login-card">
                <div className="admin-login-header">
                    <Brand />
                    <span className="admin-login-security">
                        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.8">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 3 4.5 6v5.5c0 4.6 3.2 7.8 7.5 9.5 4.3-1.7 7.5-4.9 7.5-9.5V6L12 3Z" />
                            <path strokeLinecap="round" strokeLinejoin="round" d="M9.5 12h5M12 9.5v5" />
                        </svg>
                    </span>
                    <h1 className="mt-5 font-heading text-2xl font-extrabold tracking-tight">Admin sign in</h1>
                    <p>Sign in to manage Skill-Verse.</p>
                </div>

                <form className="admin-login-form" onSubmit={handleSubmit}>
                    <div>
                        <label htmlFor="admin-email">Email address</label>
                        <input
                            autoComplete="username"
                            id="admin-email"
                            onChange={(event) => setEmail(event.target.value)}
                            placeholder="admin@example.com"
                            required
                            type="email"
                            value={email}
                        />
                    </div>

                    <div>
                        <label htmlFor="admin-password">Password</label>
                        <input
                            autoComplete="current-password"
                            id="admin-password"
                            onChange={(event) => setPassword(event.target.value)}
                            placeholder="Enter your password"
                            required
                            type="password"
                            value={password}
                        />
                    </div>

                    {error && (
                        <p aria-live="polite" className="admin-login-error">
                            {error}
                        </p>
                    )}

                    <button
                        className="admin-login-submit"
                        disabled={loading}
                        type="submit"
                    >
                        {loading ? <><Loader2 className="animate-spin" size={17} /> Signing in...</> : "Sign in to admin panel"}
                    </button>
                </form>

                <p className="admin-login-footnote">
                    Administrator access is verified with Supabase.
                </p>
            </section>
        </main>
    );
}
