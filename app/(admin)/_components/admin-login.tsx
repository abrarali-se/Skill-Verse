"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Brand } from "@/components/shared/brand";
import { authErrorMessage } from "@/lib/auth-messages";
import { createClient } from "@/lib/client";
import { hardNavigate } from "@/lib/hard-navigate";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { AdminIcon } from "./admin-icon";

/** These are safe to show. Anything else stays generic, so this page doesn't reveal who has an account. */
const VISIBLE_ERRORS = new Set(["account_locked", "account_suspended", "rate_limited", "unavailable"]);

export function AdminLogin() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (loading) return;
        setLoading(true);
        setError("");

        try {
            const response = await fetch("/api/auth/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email: email.trim().toLowerCase(), password, remember: false }),
            });

            if (!response.ok) {
                const result = await response.json().catch(() => null) as { code?: string; message?: string } | null;
                setLoading(false);
                setError(result?.code && VISIBLE_ERRORS.has(result.code) && result.message ? result.message : "Incorrect email or password.");
                return;
            }

            const sessionResponse = await fetch("/api/admin/session", {
                cache: "no-store",
            });
            if (!sessionResponse.ok) {
                await createClient().auth.signOut();
                setLoading(false);
                setError("This account doesn't have administrator access.");
                return;
            }

            hardNavigate("/admin");
        } catch (signInError) {
            setLoading(false);
            setError(authErrorMessage(signInError, "We couldn't sign you in. Please try again."));
        }
    }

    return (
        <main className="ad-login">
            <div aria-hidden="true" className="ad-login-grid" />
            <div className="ad-login-toggle"><ThemeToggle /></div>

            <section className="ad-login-card sv-page">
                <Link href="/" aria-label="Skill-Verse home"><Brand /></Link>
                <span className="ad-login-icon"><AdminIcon name="shield" size={22} /></span>
                <h1>Admin sign in</h1>
                <p>This area is for Skill-Verse administrators only.</p>

                <form onSubmit={handleSubmit}>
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

                    <label htmlFor="admin-password">Password</label>
                    <div className="ad-login-password">
                        <input
                            autoComplete="current-password"
                            id="admin-password"
                            onChange={(event) => setPassword(event.target.value)}
                            placeholder="Enter your password"
                            required
                            type={showPassword ? "text" : "password"}
                            value={password}
                        />
                        <button
                            type="button"
                            aria-label={showPassword ? "Hide password" : "Show password"}
                            onClick={() => setShowPassword((value) => !value)}
                        >
                            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                    </div>

                    {error && <p aria-live="polite" className="ad-login-error">{error}</p>}

                    <button className="ad-btn ad-btn-primary ad-login-submit" disabled={loading} type="submit">
                        {loading ? <><Loader2 className="animate-spin" size={17} /> Signing in...</> : "Sign in"}
                    </button>
                </form>
            </section>
        </main>
    );
}
