"use client";

import { AuthButton } from "@/components/shared/auth-button";
import { PasswordRules } from "@/components/shared/password-rules";
import Link from "next/link";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { SignUpInput, signUpSchema } from "@/schemas/auth";
import { toast } from "sonner";
import { Field, FieldGroup } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { createClient } from "@/lib/client";
import { useRouter } from "next/navigation";
import { Divider } from "@/components/shared/divider";
import { GoogleIcon } from "@/components/shared/google-icon";
import { Button } from "@/components/ui/button";
import { FormInput, FormPassword } from "@/components/shared";
import { Lock, Mail, User } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";

export function SignupForm() {
  const router = useRouter();

  const {
    control,
    handleSubmit,
    formState: { isSubmitting: isPending },
  } = useForm<SignUpInput>({
    resolver: zodResolver(signUpSchema),
    defaultValues: {
      fullName: "",
      email: "",
      password: "",
    },
  });

  const password = useWatch({
    control,
    name: "password",
  });

  async function onSubmit(data: SignUpInput) {
    const supabase = createClient();
    try {
      const statusResponse = await fetch(
        `/api/auth/account-status?email=${encodeURIComponent(data.email)}`,
      );
      const status = (await statusResponse.json()) as {
        exists?: boolean;
        confirmed?: boolean;
        providers?: string[];
        error?: string;
      };

      if (!statusResponse.ok) {
        throw new Error(status.error ?? "Unable to check account status");
      }

      if (status.exists && status.confirmed) {
        if (
          status.providers?.includes("google") &&
          !status.providers.includes("email")
        ) {
          throw new Error(
            "This email already has a Google account. Continue with Google or sign in.",
          );
        }
        throw new Error(
          "An account with this email already exists. Please sign in.",
        );
      }

      const { data: authData, error } = await supabase.auth.signUp({
        email: data.email,
        password: data.password,
        options: {
          emailRedirectTo: `${window.location.origin}/confirm?next=${encodeURIComponent("/profile/complete")}`,
          data: {
            full_name: data.fullName,
          },
        },
      });
      if (error) throw error;
      toast.success("Account created successfully!");
      router.push(authData.session ? "/profile/complete" : "/signup-success");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "An error occurred");
    }
  }

  async function handleWithGoogle() {
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/callback?next=/profile/complete`,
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
          name="fullName"
          label="Full Name"
          placeholder="Abrar Ali"
          type="text"
          leftIcon={<User />}
          autoComplete="name"
        />
        <FormInput
          control={control}
          name="email"
          label="Email"
          placeholder="you@university.edu.pk"
          type="email"
          leftIcon={<Mail />}
          autoComplete="email"
        />
        <FormPassword
          control={control}
          name="password"
          label="Password"
          autoComplete="new-password"
        />

        <PasswordRules password={password} />
      </FieldGroup>

      <Field>
        <div className="flex items-start space-x-2">
          <Checkbox id="accept-terms" required className="mt-0.5" />
          <Label
            htmlFor="accept-terms"
            className="text-sm font-normal leading-relaxed peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
          >
            I agree to the{" "}
            <Link
              href="/terms"
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold text-primary hover:underline"
            >
              Terms of Service
            </Link>{" "}
            and{" "}
            <Link
              href="/privacy"
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold text-primary hover:underline"
            >
              Privacy Policy.
            </Link>
          </Label>
        </div>
      </Field>

      <Field>
        <Button type="submit" disabled={isPending}>
          {isPending ? (
            <>
              <Spinner /> Creating...
            </>
          ) : (
            "Create Account"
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
        Already have an account?{" "}
        <Link
          href="/auth/login"
          className="border-0 bg-transparent text-[12px] font-bold text-auth-link hover:underline"
        >
          Sign in
        </Link>
      </p>
    </form>
  );
}
