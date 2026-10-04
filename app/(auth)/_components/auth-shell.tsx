"use client";

import { useState } from "react";
import { Brand } from "@/components/shared/brand";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { AuthHeading } from "@/components/shared/auth-heading";
import { StoryPanel } from "./story-panel";
import { LoginForm } from "./login-form";
import { SignupForm } from "./signup-form";
import { ForgotForm } from "./forgot-form";
import { VerifyMethod } from "./verify-method";
import { VerifyOtp } from "./verify-otp";
import { VerifyLink } from "./verify-link";
import { ResetForm } from "./reset-form";
import { AUTH_SCREEN_META, type AuthScreen } from "@/types/auth";
import { cn } from "@/lib/utils/cn";

export function AuthShell() {
    const [screen, setScreen] = useState<AuthScreen>("login");
    const [otpBackTo, setOtpBackTo] = useState<AuthScreen>("verify-method");
    const [otpNextScreen, setOtpNextScreen] = useState<AuthScreen>("login");

    const meta = AUTH_SCREEN_META[screen];

    function goTo(s: AuthScreen) {
        setScreen(s);
    }

    function handleForgotReset() {
        setOtpBackTo("forgot");
        setOtpNextScreen("reset");
        setScreen("verify-otp");
    }

    function handleSignupVerify() {
        setOtpBackTo("verify-method");
        setOtpNextScreen("login");
    }

    return (
        <main className="grid min-h-screen lg:grid-cols-[minmax(420px,0.92fr)_minmax(560px,1.08fr)]">
            <StoryPanel />

            <section className="relative flex min-h-screen items-center justify-center px-5 py-[52px] sm:px-[7%] bg-[radial-gradient(circle_at_100%_0%,rgba(155,215,181,0.13),transparent_26%),#fbfcfb] dark:bg-[radial-gradient(circle_at_100%_0%,rgba(30,89,65,0.2),transparent_26%),#0a1610]">
                {/* Mobile header */}
                <div className="fixed top-0 right-0 left-0 z-50 flex h-[83px] items-center justify-between border-b border-[#e8edea] bg-white/80 px-5 backdrop-blur-md sm:px-[7%] lg:hidden dark:border-[#1e3028] dark:bg-[#0a1610]/80">
                    <Brand />
                    <div className="flex items-center gap-3">
                        <ThemeToggle />
                        <span className="text-[10px] font-bold uppercase tracking-[0.5px] text-[#89968f] dark:text-[#5e7a6c]">
                            Member access
                        </span>
                    </div>
                </div>

                {/* Desktop theme toggle */}
                <div className="absolute top-6 right-6 hidden lg:block">
                    <ThemeToggle />
                </div>

                <div
                    className={cn(
                        "w-full pt-[100px] lg:pt-0",
                        screen === "signup" ? "max-w-[540px]" : "max-w-[445px]"
                    )}
                >
                    <AuthHeading
                        eyebrow={meta.eyebrow}
                        title={meta.title}
                        description={meta.description}
                    />

                    {screen === "login" && <LoginForm goTo={goTo} />}
                    {screen === "signup" && <SignupForm goTo={goTo} />}
                    {screen === "forgot" && (
                        <ForgotForm goTo={goTo} onSendReset={handleForgotReset} />
                    )}
                    {screen === "verify-method" && (
                        <VerifyMethod
                            goTo={(s) => {
                                if (s === "verify-otp") handleSignupVerify();
                                goTo(s);
                            }}
                        />
                    )}
                    {screen === "verify-otp" && (
                        <VerifyOtp
                            goTo={goTo}
                            backTo={otpBackTo}
                            nextScreen={otpNextScreen}
                        />
                    )}
                    {screen === "verify-link" && <VerifyLink goTo={goTo} />}
                    {screen === "reset" && <ResetForm goTo={goTo} />}
                </div>
            </section>
        </main>
    );
}