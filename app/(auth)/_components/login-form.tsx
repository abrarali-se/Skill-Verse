"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";

import { AuthButton } from "@/components/shared/auth-button";
import { Divider } from "@/components/shared/divider";
import { FormInput, FormPassword } from "@/components/shared";
import { GoogleIcon } from "@/components/shared/google-icon";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldGroup } from "@/components/ui/field";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { createClient } from "@/lib/client";
import { safeNextPath } from "@/lib/safe-next-path";
import { LoginInput, loginSchema } from "@/schemas/auth";
import { ArrowRight, Mail } from "lucide-react";

type AccountCheck = {
  status: string;
  message: string;
};

export default function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isGooglePending, setIsGooglePending] = useState(false);
  const [isResendingVerification, setIsResendingVerification] = useState(false);
  const [unverifiedEmail, setUnverifiedEmail] = useState<string | null>(null);

  useEffect(() => {
    if (!searchParams) return;

    const error = searchParams.get("error");
    const messages: Record<string, string> = {
      google_requires_email_password:
        "This account uses email and password. Sign in with your password.",
      oauth_callback_failed: "Google sign-in could not be completed.",
      oauth_user_failed: "Google sign-in could not identify your account.",
      missing_code: "Google sign-in was cancelled or expired.",
    };

    if (error && messages[error]) {
      toast.error(messages[error]);
    }
  }, [searchParams]);

  const {
    control,
    handleSubmit,
    formState: { isSubmitting: isEmailPending },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  async function checkAccount(email: string): Promise<AccountCheck | null> {
    const response = await fetch(
      `/api/auth/account-check?purpose=login&email=${encodeURIComponent(email)}`,
      { cache: "no-store" },
    );

    if (!response.ok) return null;
    return (await response.json()) as AccountCheck;
  }

  async function handleResendVerification() {
    if (!unverifiedEmail) return;

    const supabase = createClient();
    setIsResendingVerification(true);

    try {
      const { error } = await supabase.auth.resend({
        type: "signup",
        email: unverifiedEmail,
      });

      if (error) throw error;
      toast.success("Verification email sent. Check your inbox.");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to resend verification email.",
      );
    } finally {
      setIsResendingVerification(false);
    }
  }

  async function onSubmit(data: LoginInput) {
    const normalizedEmail = data.email.trim().toLowerCase();
    setUnverifiedEmail(null);

    try {
      const account = await checkAccount(normalizedEmail);

      if (account?.status === "unverified_exists") {
        router.replace(
          `/signup-success?email=${encodeURIComponent(normalizedEmail)}`,
        );
        return;
      }

      if (account?.status === "google_exists") {
        toast.error("This account uses Google sign-in.");
        return;
      }

      if (account?.status === "available") {
        toast.error("No account found. Please sign up first.");
        return;
      }

      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: normalizedEmail,
        password: data.password,
      });

      if (error) {
        if (error.message.toLowerCase().includes("email not confirmed")) {
          setUnverifiedEmail(normalizedEmail);
          router.replace(
            `/signup-success?email=${encodeURIComponent(normalizedEmail)}`,
          );
          return;
        }

        if (error.message.toLowerCase().includes("invalid login credentials")) {
          throw new Error("Invalid email or password.");
        }

        throw error;
      }

      toast.success("Logged in successfully.");
      const requestedNext = new URLSearchParams(window.location.search).get("next");
      const next =
        requestedNext && requestedNext !== "/"
          ? safeNextPath(requestedNext, "/skill-swap")
          : "/skill-swap";
      router.replace(next);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to sign in.");
    }
  }

  async function handleWithGoogle() {
    setIsGooglePending(true);
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/callback?next=/skill-swap`,
      },
    });

    if (error) {
      setIsGooglePending(false);
      toast.error("Google sign-in could not be started.");
    }
  }

  return (
    <form className="flex flex-col gap-4.5" onSubmit={handleSubmit(onSubmit)}>
      <FieldGroup>
        <FormInput
          control={control}
          name="email"
          label="Email address"
          placeholder="name@example.com"
          type="email"
          leftIcon={<Mail />}
          autoComplete="email"
        />

        <FormPassword
          control={control}
          name="password"
          label="Password"
          placeholder="Enter your password"
          autoComplete="current-password"
        />
      </FieldGroup>

      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Checkbox id="remember" />
          <Label htmlFor="remember" className="text-[12px] font-medium leading-none">
            Remember me
          </Label>
        </div>

        <Link
          href="/forgot-password"
          className="text-[12px] font-bold text-auth-link hover:underline"
        >
          Forgot password?
        </Link>
      </div>

      <Field className="gap-2">
        <Button type="submit" disabled={isEmailPending || isGooglePending}>
          {isEmailPending ? (
            <>
              <Spinner /> Signing in...
            </>
          ) : (
            <>
              Sign in <ArrowRight />
            </>
          )}
        </Button>

        {unverifiedEmail && (
          <Button
            type="button"
            variant="outline"
            onClick={() => void handleResendVerification()}
            disabled={isEmailPending || isResendingVerification}
          >
            {isResendingVerification ? <Spinner /> : "Verify email"}
          </Button>
        )}
      </Field>

      <Divider text="or" />

      <AuthButton
        onClick={handleWithGoogle}
        isPending={isGooglePending}
        disabled={isEmailPending}
        loadingText="Opening Google..."
      >
        <GoogleIcon />
        Continue with Google
      </AuthButton>

      <p className="mt-px text-center text-[12px] text-auth-muted">
        New to Skill-Verse?{" "}
        <Link href="/signup" className="font-bold text-auth-link hover:underline">
          Create account
        </Link>
      </p>
    </form>
  );
}
