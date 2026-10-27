"use client";

import { TextField } from "@/components/shared/text-field";
import { AuthButton } from "@/components/shared/auth-button";
import { BackButton } from "@/components/shared/back-button";
import { PasswordRules } from "@/components/shared/password-rules";
import { Icon } from "@/components/shared/icons";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ResetPasswordInput, resetPasswordSchema } from "@/schemas/auth";
import { createClient } from "@/lib/client";
import { toast } from "sonner";
import { Field, FieldError, FieldGroup } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { useRouter } from "next/navigation";
import { FormPassword } from "@/components/shared";
import { Button } from "@/components/ui/button";

export function ResetForm() {
  const router = useRouter();
  const {
  control,
  handleSubmit,
  formState: { isSubmitting: isPending },
} = useForm<ResetPasswordInput>({
  resolver: zodResolver(resetPasswordSchema),
  mode: "onChange",
  defaultValues: {
    password: "",
    confirmPassword: "",
  },
});

  const password = useWatch({
    control,
    name: "password",
  });

  async function onSubmit(data: ResetPasswordInput) {
    const supabase = createClient();

    try {
      const { error } = await supabase.auth.updateUser({
        password: data.password,
      });
      if (error) throw error;
      toast.success(
        "Password reset successfully. Sign in with your new password.",
      );
      router.replace("/login");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "An error occurred");
    }
  }

  return (
    <>
      <BackButton onClick={() => router.push("/auth/login")} />
      <form className="flex flex-col gap-4.5" onSubmit={handleSubmit(onSubmit)}>
        <FieldGroup>
          <FormPassword
  control={control}
  name="password"
  label="Password"
  autoComplete="new-password"
/>

<FormPassword
  control={control}
  name="confirmPassword"
  label="Confirm Password"
  autoComplete="new-password"
/>

<PasswordRules password={password} />
        </FieldGroup>

        <Field>
          <Button type="submit" disabled={isPending}>
            {isPending ? (
              <>
                <Spinner /> Resetting...
              </>
            ) : (
              <>
                Reset Password <Icon name="arrow" size={18} />
              </>
            )}
          </Button>
        </Field>
      </form>
    </>
  );
}
