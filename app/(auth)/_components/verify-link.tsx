"use client";

import { BackButton } from "@/components/shared/back-button";
import { AuthButton } from "@/components/shared/auth-button";
import { Icon } from "@/components/shared/icons";
import { useRouter } from "next/navigation";

export function VerifyLinkForm() {
    const router = useRouter();
    return (
        <>
            <BackButton onClick={() => { router.push("/auth/signup"); }} />
            <div className="flex flex-col gap-4.5">
                <div className="relative mx-auto grid h-19 w-19 place-items-center rounded-[22px] bg-auth-verified-background text-auth-verified-foreground">
                    <Icon name="mail" size={30} />
                    <i className="absolute -bottom-0.75 -right-0.75 grid h-6.25 w-6.25 place-items-center rounded-full border-[3px] border-auth-background bg-auth-verification-check not-italic text-white">
                        <Icon name="check" size={13} />
                    </i>
                </div>

                <div className="grid gap-2.25 rounded-xl bg-auth-surface-muted p-[14px_16px]">
                    {[
                        "Open the email from Skill-Verse",
                        'Select "Verify email address"',
                        "Return here to complete your profile",
                    ].map((step, i) => (
                        <span key={step} className="flex items-center gap-2.25 text-[11px] text-auth-muted">
                            <b className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-auth-step-background text-[9px] font-bold not-italic text-auth-success">
                                {i + 1}
                            </b>
                            {step}
                        </span>
                    ))}
                </div>

                <AuthButton onClick={() => {router.push('/login') }}>
                    I&apos;ve verified my email <Icon name="arrow" size={18} />
                </AuthButton>

                {/* <AuthButton variant="secondary">Resend verification email</AuthButton> */}

                <p className="text-center text-[12px] text-auth-muted">
                    Wrong email?{" "}
                    <button type="button" onClick={() => { router.push("/auth/signup"); }} className="border-0 bg-transparent font-bold text-auth-link">
                        Change it
                    </button>
                </p>
            </div>
        </>
    );
}