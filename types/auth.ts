export type AuthScreen =
    | "login"
    | "signup"
    | "forgot"
    | "verify-method"
    | "verify-otp"
    | "verify-link"
    | "reset";

export interface AuthScreenMeta {
    eyebrow: string;
    title: string;
    description: string;
}

export const AUTH_SCREEN_META: Record<AuthScreen, AuthScreenMeta> = {
    login: {
        eyebrow: "Sign in",
        title: "Welcome back",
        description: "Enter your details to continue to Skill-Verse.",
    },
    signup: {
        eyebrow: "Get started",
        title: "Create your account",
        description: "Set up your account and start learning with others.",
    },
    forgot: {
        eyebrow: "Account recovery",
        title: "Reset your password",
        description: "Enter your email and we'll send you a secure reset code.",
    },
    "verify-method": {
        eyebrow: "Email verification",
        title: "Choose a method",
        description: "Select how you would like to verify your email.",
    },
    "verify-otp": {
        eyebrow: "Email verification",
        title: "Enter verification code",
        description: "Enter the 6-digit code sent to your email address.",
    },
    "verify-link": {
        eyebrow: "Email verification",
        title: "Check your inbox",
        description: "We sent a verification link to your email address.",
    },
    reset: {
        eyebrow: "New password",
        title: "Set a new password",
        description: "Use at least 8 characters and a mix of letters and symbols.",
    },
};