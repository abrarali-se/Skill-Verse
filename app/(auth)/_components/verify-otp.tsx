"use client";

import { useState } from "react";
import { BackButton } from "@/components/shared/back-button";
import { AuthButton } from "@/components/shared/auth-button";
import { Icon } from "@/components/shared/icons";
import type { AuthScreen } from "@/types/auth";

interface VerifyOtpProps {
    goTo: (screen: AuthScreen) => void;
    backTo: AuthScreen;
    nextScreen: AuthScreen;
}

export function VerifyOtp({ goTo, backTo, nextScreen }: VerifyOtpProps) {
    const [code, setCode] = useState(["", "", "", "", "", ""]);

    function handleChange(index: number, value: string) {
        const digit = value.replace(/\D/g, "");
        const next = [...code];
        next[index] = digit;
        setCode(next);
    }

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        goTo(nextScreen);
        // TODO: Backend will implement OTP verification here
    }

    return (
        <>
            <BackButton onClick={() => goTo(backTo)} />
            <form className="flex flex-col gap-[18px]" onSubmit={handleSubmit}>
                {/* OTP inputs */}
                <div className="grid grid-cols-6 gap-[6px] sm:gap-[9px]">
                    {code.map((value, index) => (
                        <input
                            key={index}
                            aria-label={`Digit ${index + 1}`}
                            inputMode="numeric"
                            maxLength={1}
                            value={value}
                            onChange={(e) => handleChange(index, e.target.value)}
                            className="aspect-square w-full rounded-[9px] border border-[#dce4df] bg-white text-center font-heading text-[18px] font-bold text-[#173c2e] outline-none transition-all focus:border-[#50a97a] focus:shadow-[0_0_0_4px_rgba(80,169,122,0.1)] sm:rounded-[11px] sm:text-[22px] dark:border-[#2a3a32] dark:bg-[#0f1f18] dark:text-[#e2f0e8] dark:focus:border-[#50a97a] dark:focus:shadow-[0_0_0_4px_rgba(80,169,122,0.15)]"
                        />
                    ))}
                </div>

                {/* Timer */}
                <div className="-mt-1.5 flex justify-between text-[11px] text-[#87938c] dark:text-[#5e7a6c]">
                    <span>Code expires in</span>
                    <strong className="text-[#2b7b53] dark:text-[#8ed3ac]">14:32</strong>
                </div>

                <AuthButton type="submit">
                    Verify email
                    <Icon name="arrow" size={18} />
                </AuthButton>

                <p className="text-center text-xs text-[#75837c] dark:text-[#6b8475]">
                    Didn&apos;t receive the email?{" "}
                    <button
                        type="button"
                        className="border-0 bg-transparent font-bold text-[#24754d] dark:text-[#8ed3ac]"
                    >
                        Resend code
                    </button>
                </p>
            </form>
        </>
    );
}