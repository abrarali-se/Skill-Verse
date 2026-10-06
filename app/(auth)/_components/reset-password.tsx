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

export function ResetForm() {
  const router = useRouter();
  const {
    control,
    handleSubmit,
    formState: { isSubmitting: isPending },
  } = useForm<ResetPasswordInput>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      password: "",
      confirmPassword: "",
    },
  });

  const password = useWatch({
    control,
    name: "password",
    defaultValue: "",
  });

  async function onSubmit(data: ResetPasswordInput) {
    const supabase = createClient();

    try {
      const { error } = await supabase.auth.updateUser({
        password: data.password,
      });
      if (error) throw error;

      const { error: signOutError } = await supabase.auth.signOut({
        scope: "local",
      });
      if (signOutError) {
        throw new Error(
          `Password was updated, but signing out failed: ${signOutError.message}`,
        );
      }

      toast.success("Password reset successfully. Sign in with your new password.");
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
          {/* Password */}
          <Controller
            name="password"
            control={control} // Updated from form.control
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <TextField
                  {...field}
                  icon="lock"
                  label="New Password"
                  placeholder="Enter your password"
                  type="password"
                />
                {fieldState.invalid && (
                  <FieldError errors={[fieldState.error]} />
                )}
              </Field>
            )}
          />
          <Controller
            name="confirmPassword"
            control={control} // Updated from form.control
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <TextField
                  {...field}
                  icon="lock"
                  label="Confirm Password"
                  placeholder="Confirm your password"
                  type="password"
                />
                {fieldState.invalid && (
                  <FieldError errors={[fieldState.error]} />
                )}
              </Field>
            )}
          />
        </FieldGroup>
        <PasswordRules password={password} />

        <Field>
          <AuthButton type="submit">
            {isPending ? (
              <>
                <Spinner /> Resetting...
              </>
            ) : (
              <>
                Reset Password <Icon name="arrow" size={18} />
              </>
            )}
          </AuthButton>
        </Field>
      </form>
    </>
  );
}
