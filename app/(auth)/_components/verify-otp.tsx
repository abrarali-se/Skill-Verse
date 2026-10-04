"use client";

import { useRef, useState } from "react";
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
    const inputsRef = useRef<(HTMLInputElement | null)[]>([]);

    function handleChange(index: number, value: string) {
        const digit = value.replace(/\D/g, "");
        const next = [...code];
        next[index] = digit;
        setCode(next);
        if (digit && index < 5) {
            inputsRef.current[index + 1]?.focus();
        }
    }

    function handleKeyDown(index: number, e: React.KeyboardEvent) {
        if (e.key === "Backspace" && !code[index] && index > 0) {
            inputsRef.current[index - 1]?.focus();
        }
    }

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        goTo(nextScreen);
        // TODO: Backend — supabase.auth.verifyOtp()
    }

    return (
        <>
            <BackButton onClick={() => goTo(backTo)} />
            <form className="flex flex-col gap-[18px]" onSubmit={handleSubmit}>
                <div className="grid grid-cols-6 gap-[6px] sm:gap-[9px]">
                    {code.map((value, index) => (
                        <input
                            key={index}
                            ref={(el) => { inputsRef.current[index] = el; }}
                            aria-label={`Digit ${index + 1}`}
                            inputMode="numeric"
                            maxLength={1}
                            value={value}
                            onChange={(e) => handleChange(index, e.target.value)}
                            onKeyDown={(e) => handleKeyDown(index, e)}
                            className="aspect-square w-full rounded-[9px] border border-[#dce4df] bg-white text-center font-heading text-[18px] font-bold text-[#173c2e] outline-none transition-all duration-[160ms] focus:border-[#50a97a] focus:shadow-[0_0_0_4px_rgba(80,169,122,0.1)] sm:rounded-[11px] sm:text-[22px] dark:border-[#2a3a32] dark:bg-[#0f1f18] dark:text-[#e2f0e8] dark:focus:border-[#50a97a] dark:focus:shadow-[0_0_0_4px_rgba(80,169,122,0.15)]"
                        />
                    ))}
                </div>

                <div className="-mt-[6px] flex justify-between text-[11px] text-[#87938c] dark:text-[#5e7a6c]">
                    <span>Code expires in</span>
                    <strong className="text-[#2b7b53] dark:text-[#8ed3ac]">14:32</strong>
                </div>

                <AuthButton type="submit">
                    Verify email <Icon name="arrow" size={18} />
                </AuthButton>

                <p className="text-center text-[12px] text-[#75837c] dark:text-[#6b8475]">
                    Didn&apos;t receive the email?{" "}
                    <button type="button" className="border-0 bg-transparent font-bold text-[#24754d] dark:text-[#8ed3ac]">
                        Resend code
                    </button>
                </p>
            </form>
        </>
    );
}