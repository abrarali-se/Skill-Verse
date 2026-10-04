"use client";

import { TextField } from "@/components/shared/text-field";
import { AuthButton } from "@/components/shared/auth-button";
import { BackButton } from "@/components/shared/back-button";
import { PasswordRules } from "@/components/shared/password-rules";
import { Icon } from "@/components/shared/icons";
import type { AuthScreen } from "@/types/auth";

interface ResetFormProps {
    goTo: (screen: AuthScreen) => void;
}

export function ResetForm({ goTo }: ResetFormProps) {
    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        goTo("login");
        // TODO: Backend will implement password reset here
    }

    return (
        <>
            <BackButton onClick={() => goTo("login")} />
            <form className="flex flex-col gap-[18px]" onSubmit={handleSubmit}>
                <TextField
                    icon="lock"
                    label="New password"
                    placeholder="Enter new password"
                    type="password"
                    name="newPassword"
                />
                <TextField
                    icon="lock"
                    label="Confirm new password"
                    placeholder="Re-enter new password"
                    type="password"
                    name="confirmPassword"
                />
                <PasswordRules />
                <AuthButton type="submit">
                    Reset password
                    <Icon name="arrow" size={18} />
                </AuthButton>
            </form>
        </>
    );
}