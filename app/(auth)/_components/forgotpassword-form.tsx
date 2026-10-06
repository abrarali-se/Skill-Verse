"use client";

import { TextField } from "@/components/shared/text-field";
import { AuthButton } from "@/components/shared/auth-button";
import { BackButton } from "@/components/shared/back-button";
import { Icon } from "@/components/shared/icons";
import { ForgotPasswordInput, forgotPasswordSchema } from "@/schemas/auth";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createClient } from "@/lib/client";
import { toast } from "sonner";
import { Field, FieldError, FieldGroup } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { useRouter } from "next/navigation";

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
      const { error } = await supabase.auth.resetPasswordForEmail(data.email, {
        redirectTo: `${window.location.origin}/auth/reset-password`,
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
          {/* Email */}
          <Controller
            name="email"
            control={control} // Updated from form.control
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <TextField
                  {...field}
                  icon="mail"
                  label="Email address"
                  placeholder="you@university.edu.pk"
                  type="email"
                />
                {fieldState.invalid && (
                  <FieldError errors={[fieldState.error]} />
                )}
              </Field>
            )}
          />
        </FieldGroup>

        <Field>
          <AuthButton type="submit">
            {isPending ? (
              <>
                <Spinner /> Sending...
              </>
            ) : (
              <>
                Send reset link <Icon name="arrow" size={18} />
              </>
            )}
          </AuthButton>
        </Field>
        <div className="flex items-center gap-2.75 rounded-[10px] bg-[#f0f6f2] p-[12px_14px] text-[11px] leading-normal text-[#68776f] dark:bg-[#122a20] dark:text-[#8a9e93]">
          <span className="text-[#39815b] dark:text-[#8ed3ac]">
            <Icon name="lock" size={17} />
          </span>
          For your security, the reset link will expire in 15 minutes.
        </div>
      </form>
    </>
  );
}
