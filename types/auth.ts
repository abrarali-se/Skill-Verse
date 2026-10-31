export type AuthScreen =
    | "login"
    | "signup"
    | "forgot-password"
    | "verify-method"
    | "verify-otp"
    | "verify-link"
    | "signup-success"
    | "reset-password";

export interface AuthScreenMeta {
    eyebrow: string;
    title: string;
    description: string;
}

export interface AuthStoryMeta {
    eyebrow: string;
    title: string;
    highlight: string;
    description: string;
}

export const AUTH_STORY_META: Record<AuthScreen, AuthStoryMeta> = {
    login: {
        eyebrow: "Your learning community",
        title: "Welcome",
        highlight: "back.",
        description: "Sign in to reconnect with your community and keep your learning momentum going.",
    },
    signup: {
        eyebrow: "Start something good",
        title: "Grow your skills.",
        highlight: "Together.",
        description: "Meet your people, share what you know, and build confidence one step at a time.",
    },
    "forgot-password": {
        eyebrow: "Account recovery",
        title: "Your next step",
        highlight: "starts here.",
        description: "A secure reset link will help you get back to learning with the Skill-Verse community.",
    },
    "verify-method": {
        eyebrow: "One quick step",
        title: "Make it",
        highlight: "official.",
        description: "Choose a verification option to keep your account safe and continue setting up your profile.",
    },
    "verify-otp": {
        eyebrow: "Email verification",
        title: "Check your",
        highlight: "inbox.",
        description: "Enter the six-digit code we sent you to confirm your email and continue.",
    },
    "verify-link": {
        eyebrow: "Email verification",
        title: "You're almost",
        highlight: "there.",
        description: "Open the message from Skill-Verse and follow its secure link to verify your email.",
    },
    "signup-success": {
        eyebrow: "Email verification",
        title: "Check your inbox",
        highlight: "and get started.",
        description: "We sent a verification link to your email address.",
    },
    "reset-password": {
        eyebrow: "A fresh start",
        title: "Set a password",
        highlight: "that feels right.",
        description: "Choose a strong new password to secure your account and get back to what matters.",
    },
};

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
    "forgot-password": {
        eyebrow: "Account recovery",
        title: "Reset your password",
        description: "Enter your email and we'll send you a secure reset link.",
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
        description: "Open the secure link we sent to verify your email address.",
    },
    "signup-success": {
        eyebrow: "Email verification",
        title: "Check your inbox",
        description: "Open the secure link we sent to verify your email address.",
    },
    "reset-password": {
        eyebrow: "New password",
        title: "Set a new password",
        description: "Use at least 8 characters and a mix of letters and symbols.",
    },
};