"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Mail } from "lucide-react";
import { useRouter } from "next/navigation";

import { AuthAlert, type AuthAlertProps } from "@/components/shared/auth-alert";
import { BackButton } from "@/components/shared/back-button";
import { FormInput } from "@/components/shared";
import { Icon } from "@/components/shared/icons";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { authErrorMessage } from "@/lib/auth-messages";
import { createClient } from "@/lib/client";
import { ForgotPasswordInput, forgotPasswordSchema } from "@/schemas/auth";

const RESEND_COOLDOWN = 60;

export function ForgotForm() {
  const router = useRouter();
  const [alert, setAlert] = useState<AuthAlertProps | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const {
    control,
    handleSubmit,
    formState: { isSubmitting: isPending },
  } = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: {
      email: "",
    },
  });

  useEffect(() => {
    if (cooldown <= 0) return;

    const timer = window.setTimeout(() => setCooldown((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  async function onSubmit(data: ForgotPasswordInput) {
    const email = data.email.trim().toLowerCase();
    setAlert(null);

    try {
      const checkResponse = await fetch(
        `/api/auth/account-check?purpose=password-reset&email=${encodeURIComponent(email)}`,
        { cache: "no-store" },
      );
      const check = (await checkResponse.json()) as {
        status?: string;
        canReset?: boolean;
        message?: string;
      };

      if (!checkResponse.ok || !check.canReset) {
        const action =
          check.status === "available"
            ? { href: "/signup", label: "Create an account" }
            : check.status === "unverified_exists"
              ? { href: `/signup-success?email=${encodeURIComponent(email)}`, label: "Verify email" }
              : check.status === "google_exists"
                ? { href: "/login", label: "Go to sign in" }
                : undefined;

        setAlert({
          tone: check.status === "available" ? "warning" : "error",
          message: check.message ?? "This account can't use password reset.",
          action,
        });
        return;
      }

      const { error } = await createClient().auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) throw error;

      setCooldown(RESEND_COOLDOWN);
      setAlert({ tone: "success", message: `Reset link sent to ${email}. Check your inbox and spam folder.` });
    } catch (error) {
      setAlert({ tone: "error", message: authErrorMessage(error, "We couldn't send the reset link. Please try again.") });
    }
  }

  return (
    <>
      <BackButton onClick={() => router.push("/login")} />
      <form className="au-form" onSubmit={handleSubmit(onSubmit)}>
        {alert && <AuthAlert {...alert} />}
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
        </FieldGroup>
        <Field>
          <Button type="submit" disabled={isPending || cooldown > 0}>
            {isPending ? (
              <>
                <Spinner /> Sending...
              </>
            ) : cooldown > 0 ? (
              `Send again in ${cooldown}s`
            ) : (
              "Send reset link"
            )}
          </Button>
        </Field>
        <div className="au-note">
          <Icon name="lock" size={17} />
          For your security, the reset link expires automatically.
        </div>
      </form>
    </>
  );
}
