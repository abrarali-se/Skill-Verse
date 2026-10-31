"use client";

import { AuthButton } from "@/components/shared/auth-button";
import { PasswordRules } from "@/components/shared/password-rules";
import Link from "next/link";
import { useForm, useWatch } from "react-hook-form";
import { useEffect, useState } from "react";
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
import { ArrowRight, CheckCircle2, CircleAlert, LoaderCircle, Mail, User } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";

export function SignupForm() {
  const router = useRouter();
  const [emailCheck, setEmailCheck] = useState<{
    status: string;
    message: string;
  } | null>(null);
  const [checkedEmail, setCheckedEmail] = useState("");
  const [isCheckingEmail, setIsCheckingEmail] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { isSubmitting: isPending },
  } = useForm<SignUpInput>({
    resolver: zodResolver(signUpSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      password: "",
    },
  });

  const password = useWatch({
    control,
    name: "password",
  });
  const email = useWatch({
    control,
    name: "email",
  });

  useEffect(() => {
    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail || !normalizedEmail.includes("@")) {
      return;
    }

    const controller = new AbortController();
    const timeoutId = window.setTimeout(async () => {
      setIsCheckingEmail(true);

      try {
        const response = await fetch(
          `/api/auth/account-check?email=${encodeURIComponent(normalizedEmail)}`,
          { signal: controller.signal, cache: "no-store" },
        );
        const result = (await response.json()) as {
          status: string;
          message: string;
        };
        setCheckedEmail(normalizedEmail);
        setEmailCheck(result);
      } catch (error) {
        if (!(error instanceof DOMException && error.name === "AbortError")) {
          setEmailCheck({
            status: "unavailable",
            message: "We could not check this email. Please try again.",
          });
        }
      } finally {
        setIsCheckingEmail(false);
      }
    }, 500);

    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [email]);

  const currentEmailCheck =
    checkedEmail === email.trim().toLowerCase() ? emailCheck : null;

  async function onSubmit(data: SignUpInput) {
    if (currentEmailCheck?.status !== "available") {
      toast.error(currentEmailCheck?.message ?? "Check your email address first.");
      return;
    }

    const supabase = createClient();
    try {
      const { data: authData, error } = await supabase.auth.signUp({
        email: data.email,
        password: data.password,
        options: {
          emailRedirectTo: `${window.location.origin}/confirm?next=${encodeURIComponent("/profile/complete")}`,
          data: {
            full_name: `${data.firstName} ${data.lastName}`.trim(),
          },
        },
      });
      if (error) throw error;
      toast.success(
        authData.session
          ? "Account created. Complete your profile."
          : "Account created. Check your inbox to verify your email.",
      );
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
        <div className="auth-name-fields">
          <FormInput
            control={control}
            name="firstName"
            label="First name"
            placeholder="First name"
            type="text"
            leftIcon={<User />}
            autoComplete="given-name"
          />
          <FormInput
            control={control}
            name="lastName"
            label="Last name"
            placeholder="Last name"
            type="text"
            leftIcon={<User />}
            autoComplete="family-name"
          />
        </div>
        <FormInput
          control={control}
          name="email"
          label="Email address"
          placeholder="you@university.edu.pk"
          type="email"
          leftIcon={<Mail />}
          rightIcon={
            isCheckingEmail ? (
              <LoaderCircle className="animate-spin" />
            ) : currentEmailCheck?.status === "available" ? (
              <CheckCircle2 className="text-emerald-600" />
            ) : currentEmailCheck && currentEmailCheck.status !== "available" ? (
              <CircleAlert className="text-destructive" />
            ) : undefined
          }
          autoComplete="email"
        />
        {currentEmailCheck && (
          <p
            className={`-mt-5 text-xs ${
              currentEmailCheck.status === "available"
                ? "text-emerald-600"
                : "text-destructive"
            }`}
            role={currentEmailCheck.status === "available" ? undefined : "alert"}
          >
            {currentEmailCheck.message}{" "}
            {currentEmailCheck.status !== "available" && (
              <Link
                className="font-semibold underline"
                href={
                  currentEmailCheck.status === "unverified_exists"
                    ? `/signup-success?email=${encodeURIComponent(email.trim().toLowerCase())}`
                    : "/login"
                }
              >
                {currentEmailCheck.status === "unverified_exists"
                  ? "Verify email"
                  : "Sign in"}
              </Link>
            )}
          </p>
        )}
        <FormPassword
          control={control}
          name="password"
          label="Password"
          placeholder="Create a strong password"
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
        <Button
          type="submit"
          disabled={isPending || isCheckingEmail || currentEmailCheck?.status !== "available"}
        >
          {isPending ? (
            <>
              <Spinner /> Creating...
            </>
          ) : (
            <>
              Create account <ArrowRight />
            </>
          )}
        </Button>
      </Field>

      <Divider text="or" />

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
          href="/login"
          className="border-0 bg-transparent text-[12px] font-bold text-auth-link hover:underline"
        >
          Sign in
        </Link>
      </p>
    </form>
  );
}
