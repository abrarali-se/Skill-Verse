"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { AuthButton } from "@/components/shared/auth-button";
import { Divider } from "@/components/shared/divider";
import Link from "next/link";
import { Field, FieldGroup } from "@/components/ui/field";
import { LoginInput, loginSchema } from "@/schemas/auth";
import { Spinner } from "@/components/ui/spinner";
import { createClient } from "@/lib/client";
import { safeNextPath } from "@/lib/safe-next-path";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { GoogleIcon } from "@/components/shared/google-icon";
import { Button } from "@/components/ui/button";
import { FormInput, FormPassword } from "@/components/shared";
import { Lock, Mail } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";

export default function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const error = searchParams.get("error");
    const messages: Record<string, string> = {
      google_requires_email_password:
        "This account uses email and password. Enter your password to sign in, or use Forgot password.",
      oauth_callback_failed:
        "Google sign-in could not be completed. Please try again.",
      oauth_user_failed:
        "Google sign-in could not identify your account. Please try again.",
      missing_code:
        "Google sign-in was cancelled or expired. Please try again.",
    };

    if (error && messages[error]) {
      toast.error(messages[error]);
    }
  }, [searchParams]);

  const {
    control,
    handleSubmit,
    formState: { isSubmitting: isPending },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  async function onSubmit(data: LoginInput) {
    const supabase = createClient();

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: data.email,
        password: data.password,
      });
      if (error) {
        if (error.message.toLowerCase().includes("email not confirmed")) {
          throw new Error(
            "Email not confirmed. Please verify your email before signing in.",
          );
        }
        if (error.message.toLowerCase().includes("invalid login credentials")) {
          throw new Error(
            "Invalid email or password. If you do not have an account, please sign up.",
          );
        }
        throw error;
      }
      toast.success("login in successfully!");
      const next = new URLSearchParams(window.location.search).get("next");
      router.push(safeNextPath(next, "/skill-swap"));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "An error occurred");
    }
  }

  async function handleWithGoogle() {
    const supabase = createClient();
    const { error} = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/callback?next=/skill-swap`,
        skipBrowserRedirect: false,
      },
    });

    if (error) {
      toast.error(error.message);
    }
  }

  return (
    <form className="flex flex-col gap-4.5" onSubmit={handleSubmit(onSubmit)}>
      <FieldGroup>
        <FormInput
          control={control}
          name="email"
          label="Email"
          placeholder="john@example.com"
          type="email"
          leftIcon={<Mail />}
          autoComplete="email"
        />
          
        <FormPassword
          control={control}
          name="password"
          label="Password"
          autoComplete="current-password"
        />
      </FieldGroup>
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Checkbox id="remember" />
          <Label
            htmlFor="remember"
            className="text-[12px] font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
          >
            Remember me
          </Label>
        </div>

        <Link
          href="/auth/forgot-password"
          className="border-0 bg-transparent text-[12px] font-bold text-auth-link hover:underline"
        >
          Forgot password?
        </Link>
      </div>

      <Field>
        <Button type="submit" disabled={isPending}>
          {isPending ? (
            <>
              <Spinner /> Signing...
            </>
          ) : (
            "Sign in"
          )}
        </Button>
      </Field>

      <Divider text="or continue with" />

      <AuthButton
        onClick={handleWithGoogle}
        isPending={isPending}
        loadingText="Redirecting..."
      >
        <GoogleIcon />
        Continue with Google
      </AuthButton>

      <p className="mt-px text-center text-[12px] text-auth-muted">
        New to Skill-Verse?{" "}
        <Link
          href="/auth/signup"
          className="border-0 bg-transparent text-[12px] font-bold text-auth-link hover:underline"
        >
          Create account
        </Link>
      </p>
    </form>
  );
}
