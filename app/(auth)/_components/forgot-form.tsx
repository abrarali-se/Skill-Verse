"use client";

import { TextField } from "@/components/shared/text-field";
import { AuthButton } from "@/components/shared/auth-button";
import { BackButton } from "@/components/shared/back-button";
import { Icon } from "@/components/shared/icons";
import type { AuthScreen } from "@/types/auth";

interface ForgotFormProps {
    goTo: (screen: AuthScreen) => void;
    onSendReset: () => void;
}

export function ForgotForm({ goTo, onSendReset }: ForgotFormProps) {
    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        onSendReset();
        // TODO: Backend will implement reset email sending here
    }

    return (
        <>
            <BackButton onClick={() => goTo("login")} />
            <form className="flex flex-col gap-[18px]" onSubmit={handleSubmit}>
                <TextField
                    icon="mail"
                    label="Email address"
                    placeholder="you@university.edu.pk"
                    type="email"
                    name="email"
                />
                <AuthButton type="submit">
                    Send reset link
                    <Icon name="arrow" size={18} />
                </AuthButton>
                <div className="flex items-center gap-[11px] rounded-[10px] bg-[#f0f6f2] p-[12px_14px] text-[11px] leading-relaxed text-[#68776f] dark:bg-[#122a20] dark:text-[#8a9e93]">
                    <span className="text-[#39815b] dark:text-[#8ed3ac]">
                        <Icon name="lock" size={17} />
                    </span>
                    For your security, the reset link will expire in 15 minutes.
                </div>
            </form>
        </>
    );
}