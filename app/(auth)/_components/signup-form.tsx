"use client";

import { TextField } from "@/components/shared/text-field";
import { AuthButton } from "@/components/shared/auth-button";
import { PasswordRules } from "@/components/shared/password-rules";
import { Icon } from "@/components/shared/icons";
import type { AuthScreen } from "@/types/auth";

interface SignupFormProps {
    goTo: (screen: AuthScreen) => void;
}

export function SignupForm({ goTo }: SignupFormProps) {
    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        goTo("verify-method");
        // TODO: Backend will implement signup logic here
    }

    return (
        <form className="flex flex-col gap-[18px]" onSubmit={handleSubmit}>
            <div className="grid grid-cols-1 gap-[13px] sm:grid-cols-2">
                <TextField icon="user" label="First name" placeholder="Abrar" name="firstName" />
                <TextField icon="user" label="Last name" placeholder="Ali" name="lastName" />
            </div>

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
                placeholder="Create a strong password"
                type="password"
                name="password"
            />

            <PasswordRules />

            {/* Agreement checkbox */}
            <label className="flex cursor-pointer items-start gap-2 text-xs text-[#63726a] dark:text-[#8a9e93]">
                <input type="checkbox" required className="sr-only peer" />
                <span className="mt-0.5 grid h-[17px] w-[17px] flex-shrink-0 place-items-center rounded-[5px] border border-[#cad5cf] bg-white peer-checked:border-[#2c8a5c] peer-checked:bg-[#2c8a5c] peer-checked:shadow-[inset_0_0_0_4px_white] dark:border-[#2a3a32] dark:bg-[#0f1f18]" />
                <span>
                    I agree to the{" "}
                    <button type="button" className="border-0 bg-transparent font-bold text-[#24754d] dark:text-[#8ed3ac]">
                        Terms of Service
                    </button>{" "}
                    and{" "}
                    <button type="button" className="border-0 bg-transparent font-bold text-[#24754d] dark:text-[#8ed3ac]">
                        Privacy Policy
                    </button>
                    .
                </span>
            </label>

            <AuthButton type="submit">
                Create account
                <Icon name="arrow" size={18} />
            </AuthButton>

            <p className="mt-px text-center text-xs text-[#75837c] dark:text-[#6b8475]">
                Already have an account?{" "}
                <button
                    type="button"
                    onClick={() => goTo("login")}
                    className="border-0 bg-transparent font-bold text-[#24754d] dark:text-[#8ed3ac]"
                >
                    Sign in
                </button>
            </p>
        </form>
    );
}