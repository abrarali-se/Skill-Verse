"use client";

import { BackButton } from "@/components/shared/back-button";
import { Icon } from "@/components/shared/icons";
import { ForgotPasswordInput, forgotPasswordSchema } from "@/schemas/auth";
import {  useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createClient } from "@/lib/client";
import { toast } from "sonner";
import { Field, FieldGroup } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { useRouter } from "next/navigation";
import { FormInput } from "@/components/shared";
import { Mail } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ForgotForm() {
  const router = useRouter();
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

  async function onSubmit(data: ForgotPasswordInput) {
    const supabase = createClient();

    try {
      const statusResponse = await fetch(
        `/api/auth/account-status?email=${encodeURIComponent(data.email)}`,
      );
      const status = (await statusResponse.json()) as {
        exists?: boolean;
        confirmed?: boolean;
        error?: string;
      };

      if (!statusResponse.ok) {
        throw new Error(status.error ?? "Unable to check account status");
      }
      if (!status.exists) {
        throw new Error("No account exists with this email. Please sign up first.");
      }
      if (!status.confirmed) {
        throw new Error("Please verify your email before resetting your password.");
      }

      const { error } = await supabase.auth.resetPasswordForEmail(data.email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) throw error;
      toast.success("password reset link sent successfully!");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "An error occurred");
    }
  }

  return (
    <>
      <BackButton onClick={() => router.push("/auth/login")} />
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
        </FieldGroup>
      <Field>
        <Button type="submit" disabled={isPending}>
          {isPending ? (
            <>
              <Spinner /> Sending...
            </>
          ) : (
            "Send reset link"
          )}
        </Button>
      </Field>
        <div className="flex items-center gap-2.75 rounded-[10px] bg-auth-info-background p-[12px_14px] text-[11px] leading-normal text-auth-info-foreground">
          <span className="text-auth-info-icon">
            <Icon name="lock" size={17} />
          </span>
          For your security, the reset link will expire in 15 minutes.
        </div>
      </form>
    </>
  );
}
