"use client";

import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { AuthButton } from "@/components/shared/auth-button";
import { AuthCheckbox } from "@/components/shared/auth-checkbox";
import { Divider } from "@/components/shared/divider";
import { Icon } from "@/components/shared/icons";
import { TextField } from "@/components/shared/text-field";
import Link from "next/link";
import { Field, FieldError, FieldGroup } from "@/components/ui/field";
import { LoginInput, loginSchema } from "@/schemas/auth";
import { Spinner } from "@/components/ui/spinner";
import { createClient } from "@/lib/client";
import { safeNextPath } from "@/lib/safe-next-path";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { GoogleIcon } from "@/components/shared/google-icon";

export default function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const error = searchParams.get("error");
    const messages: Record<string, string> = {
      google_requires_email_password:
        "This account uses email and password. Enter your password to sign in, or use Forgot password.",
      oauth_callback_failed: "Google sign-in could not be completed. Please try again.",
      oauth_user_failed: "Google sign-in could not identify your account. Please try again.",
      missing_code: "Google sign-in was cancelled or expired. Please try again.",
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
          throw new Error("Email not confirmed. Please verify your email before signing in.");
        }
        if (error.message.toLowerCase().includes("invalid login credentials")) {
          throw new Error("Invalid email or password. If you do not have an account, please sign up.");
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
    const { error } = await supabase.auth.signInWithOAuth({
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
    <form
      className="flex flex-col gap-4.5"
      onSubmit={handleSubmit(onSubmit)} 
    >
      <FieldGroup>
        {/* Email */}
        <Controller
          name="email"
          control={control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <TextField
                {...field}
                label="Email address"
                icon="mail"
                iconPosition="left"
                type="email"
                placeholder="you@university.edu.pk"
                aria-invalid={fieldState.invalid}
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
        {/* Password */}
        <Controller
          name="password"
          control={control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <TextField
                {...field}
                label="Password"
                icon="lock"
                iconPosition="left"
                placeholder="Enter your password"
                type="password"
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
        
      </FieldGroup>
      <div className="flex items-center justify-between">
        <AuthCheckbox id="remember-me">Remember me</AuthCheckbox>
        <Link
          href="/auth/forgot-password"
          className="border-0 bg-transparent text-[12px] font-bold text-auth-link"
        >
          Forgot password?
        </Link>
      </div>

      <Field>
        <AuthButton type="submit">
          {isPending ? (
            <>
              <Spinner /> Signing...
            </>
          ) : (
            <>
              Sign in <Icon name="arrow" size={18} />
            </>
          )}
        </AuthButton>
      </Field>

      <Divider />

      <AuthButton variant="secondary" type="button" onClick={handleWithGoogle}>
        <GoogleIcon/> 
        Continue with Google
      </AuthButton>

      <p className="mt-px text-center text-[12px] text-auth-muted">
        New to Skill-Verse?{" "}
        <Link
          href="/auth/signup"
          className="border-0 bg-transparent font-bold text-auth-link"
        >
          Create account
        </Link>
      </p>
    </form>
  );
}
