"use client";

import { TextField } from "@/components/shared/text-field";
import { AuthButton } from "@/components/shared/auth-button";
import { Divider } from "@/components/shared/divider";
import { Icon } from "@/components/shared/icons";
import type { AuthScreen } from "@/types/auth";

interface LoginFormProps {
    goTo: (screen: AuthScreen) => void;
}

export function LoginForm({ goTo }: LoginFormProps) {
    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        // TODO: Backend will implement login logic here
    }

    return (
        <form className="flex flex-col gap-[18px]" onSubmit={handleSubmit}>
            <TextField
                icon="mail"
                label="Email address"
                placeholder="you@university.edu.pk"
                type="email"
                name="email"
            />
            <TextField
                icon="lock"
                label="Password"
                placeholder="Enter your password"
                type="password"
                name="password"
            />

            {/* Options row */}
            <div className="flex items-center justify-between">
                <label className="flex cursor-pointer items-center gap-2 text-xs text-[#63726a] dark:text-[#8a9e93]">
                    <input type="checkbox" className="sr-only peer" />
                    <span className="grid h-[17px] w-[17px] place-items-center rounded-[5px] border border-[#cad5cf] bg-white peer-checked:border-[#2c8a5c] peer-checked:bg-[#2c8a5c] peer-checked:shadow-[inset_0_0_0_4px_white] dark:border-[#2a3a32] dark:bg-[#0f1f18]" />
                    Remember me
                </label>
                <button
                    type="button"
                    onClick={() => goTo("forgot")}
                    className="border-0 bg-transparent text-xs font-bold text-[#24754d] dark:text-[#8ed3ac]"
                >
                    Forgot password?
                </button>
            </div>

            <AuthButton type="submit">
                Sign in
                <Icon name="arrow" size={18} />
            </AuthButton>

            <Divider />

            <AuthButton variant="secondary">
                <span className="bg-gradient-to-br from-[#4285f4] via-[#ea4335] via-[#fbbc05] to-[#34a853] bg-clip-text font-sans text-[17px] font-bold text-transparent">
                    G
                </span>
                Continue with Google
            </AuthButton>

            <p className="mt-px text-center text-xs text-[#75837c] dark:text-[#6b8475]">
                New to Skill-Verse?{" "}
                <button
                    type="button"
                    onClick={() => goTo("signup")}
                    className="border-0 bg-transparent font-bold text-[#24754d] dark:text-[#8ed3ac]"
                >
                    Create account
                </button>
            </p>
        </form>
    );
}