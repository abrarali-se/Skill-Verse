"use client";

import { useState, type FormEvent } from "react";
import { Brand } from "@/components/shared/brand";

interface AdminLoginProps {
    onAuthenticate: () => void;
}

// UI preview only. Replace this client-side check with server-side authorization before deployment.
const DEMO_ADMIN_EMAIL = "abrarali.se@gmail.com";
const DEMO_ADMIN_PASSWORD = "12345678";

export function AdminLogin({ onAuthenticate }: AdminLoginProps) {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");

    function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const validEmail = email.trim().toLowerCase() === DEMO_ADMIN_EMAIL;

        if (!validEmail || password !== DEMO_ADMIN_PASSWORD) {
            setError("The email or password is incorrect.");
            return;
        }

        setError("");
        onAuthenticate();
    }

    return (
        <main className="flex min-h-screen items-center justify-center bg-auth-surface-muted px-5 py-10 text-auth-foreground dark:bg-auth-background">
            <section className="w-full max-w-[420px] rounded-2xl border border-auth-border bg-auth-surface p-7 shadow-xl sm:p-9">
                <div className="mb-8 flex flex-col items-center text-center">
                    <Brand />
                    <span className="mt-6 grid size-12 place-items-center rounded-2xl bg-auth-primary-soft text-auth-primary">
                        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.8">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 3 4.5 6v5.5c0 4.6 3.2 7.8 7.5 9.5 4.3-1.7 7.5-4.9 7.5-9.5V6L12 3Z" />
                            <path strokeLinecap="round" strokeLinejoin="round" d="M9.5 12h5M12 9.5v5" />
                        </svg>
                    </span>
                    <h1 className="mt-5 font-heading text-2xl font-extrabold tracking-tight">Admin sign in</h1>
                    <p className="mt-2 text-sm text-auth-muted">Sign in to manage Skill-Verse.</p>
                </div>

                <form className="space-y-5" onSubmit={handleSubmit}>
                    <div className="space-y-2">
                        <label htmlFor="admin-email" className="text-sm font-semibold">Email address</label>
                        <input
                            autoComplete="username"
                            className="h-11 w-full rounded-lg border border-auth-border bg-auth-surface px-3.5 text-sm text-auth-foreground outline-none transition focus:border-auth-primary focus:ring-2 focus:ring-auth-focus-ring"
                            id="admin-email"
                            onChange={(event) => setEmail(event.target.value)}
                            placeholder="admin@example.com"
                            required
                            type="email"
                            value={email}
                        />
                    </div>

                    <div className="space-y-2">
                        <label htmlFor="admin-password" className="text-sm font-semibold">Password</label>
                        <input
                            autoComplete="current-password"
                            className="h-11 w-full rounded-lg border border-auth-border bg-auth-surface px-3.5 text-sm text-auth-foreground outline-none transition focus:border-auth-primary focus:ring-2 focus:ring-auth-focus-ring"
                            id="admin-password"
                            onChange={(event) => setPassword(event.target.value)}
                            placeholder="Enter your password"
                            required
                            type="password"
                            value={password}
                        />
                    </div>

                    {error && (
                        <p aria-live="polite" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
                            {error}
                        </p>
                    )}

                    <button
                        className="h-11 w-full rounded-lg bg-auth-primary px-4 text-sm font-bold text-white transition hover:bg-auth-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-auth-focus-ring focus-visible:ring-offset-2"
                        type="submit"
                    >
                        Sign in to admin panel
                    </button>
                </form>

                <p className="mt-6 text-center text-xs leading-relaxed text-auth-muted">
                    This is a temporary UI preview login. It does not use Supabase.
                </p>
            </section>
        </main>
    );
}
