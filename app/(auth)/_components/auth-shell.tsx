"use client";

import { useSearchParams } from "next/navigation";
import { useState, Suspense } from "react";
import { Brand } from "@/components/shared/brand";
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

function AuthContent() {
    const searchParams = useSearchParams();
    const [screen, setScreen] = useState<AuthScreen>(() => {
        const requestedScreen = searchParams.get("screen");
        return requestedScreen && Object.hasOwn(AUTH_SCREEN_META, requestedScreen)
            ? (requestedScreen as AuthScreen)
            : "login";
    });
    const [otpBackTo, setOtpBackTo] = useState<AuthScreen>("verify-method");
    const [otpNextScreen, setOtpNextScreen] = useState<AuthScreen>("login");

    const meta = AUTH_SCREEN_META[screen];

    function goTo(s: AuthScreen) {
        setScreen(s);
        window.history.replaceState(null, "", `/login?screen=${s}`);
    }

    function handleForgotReset() {
        setOtpBackTo("forgot");
        setOtpNextScreen("reset");
        setScreen("verify-otp");
        window.history.replaceState(null, "", `/login?screen=verify-otp`);
    }

    return (
        <main className="grid min-h-svh lg:grid-cols-[minmax(390px,0.92fr)_minmax(0,1.08fr)] xl:grid-cols-[minmax(480px,0.92fr)_minmax(0,1.08fr)]">
            {/* LEFT PANEL — Story/branding */}
            <StoryPanel screen={screen} />

            {/* RIGHT PANEL — Auth forms */}
            <section
                className="relative flex min-h-svh items-center justify-center overflow-hidden bg-[#fbfcfb] px-4.75 py-13 sm:px-[7%] dark:bg-[#0a1610]"
            >
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_100%_0%,rgba(155,215,181,0.13),transparent_26%)] dark:bg-[radial-gradient(circle_at_100%_0%,rgba(30,89,65,0.22),transparent_30%)]"
                />

                {/* Mobile header */}
                <div className="fixed left-0 right-0 top-0 z-50 flex h-18 items-center justify-between border-b border-[#e8edea] bg-white/90 px-4.75 backdrop-blur-md sm:px-[7%] lg:hidden dark:border-[#1e3028] dark:bg-[#0a1610]/90">
                    <Brand />
                    <span className="text-[10px] font-bold uppercase tracking-[0.8px] text-[#89968f] dark:text-[#8a9e93]">
                        Member access
                    </span>
                </div>

                {/* Form card */}
                <div
                    className={cn(
                        "relative z-10 w-full pt-23 lg:pt-0",
                        screen === "signup" ? "max-w-135" : "max-w-111.25"
                    )}
                >
                    <AuthHeading eyebrow={meta.eyebrow} title={meta.title} description={meta.description} />

                    {screen === "login" && <LoginForm goTo={goTo} />}
                    {screen === "signup" && <SignupForm goTo={goTo} />}
                    {screen === "forgot" && <ForgotForm goTo={goTo} onSendReset={handleForgotReset} />}
                    {screen === "verify-method" && (
                        <VerifyMethod
                            goTo={(s) => {
                                if (s === "verify-otp") {
                                    setOtpBackTo("verify-method");
                                    setOtpNextScreen("login");
                                }
                                goTo(s);
                            }}
                        />
                    )}
                    {screen === "verify-otp" && <VerifyOtp goTo={goTo} backTo={otpBackTo} nextScreen={otpNextScreen} />}
                    {screen === "verify-link" && <VerifyLink goTo={goTo} />}
                    {screen === "reset" && <ResetForm goTo={goTo} />}
                </div>
            </section>
        </main>
    );
}

export function AuthShell() {
    return (
        <Suspense fallback={null}>
            <AuthContent />
        </Suspense>
    );
}