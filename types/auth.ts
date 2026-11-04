export type AuthScreen =
    | "login"
    | "signup"
    | "forgot-password"
    | "reset-password"
    | "signup-success"
    | "error";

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
        description: "It's free, and it only takes a minute.",
    },
    "forgot-password": {
        eyebrow: "Account recovery",
        title: "Reset your password",
        description: "Enter your email and we'll send you a secure reset link.",
    },
    "reset-password": {
        eyebrow: "New password",
        title: "Set a new password",
        description: "Choose a strong password you don't use anywhere else.",
    },
    "signup-success": {
        eyebrow: "Email verification",
        title: "Check your inbox",
        description: "Open the link we sent to verify your email address.",
    },
    error: {
        eyebrow: "Something went wrong",
        title: "We couldn't finish that",
        description: "This link may be invalid or may have expired.",
    },
};
