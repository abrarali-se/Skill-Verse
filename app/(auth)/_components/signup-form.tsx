"use client";

import { TextField } from "@/components/shared/text-field";
import { AuthButton } from "@/components/shared/auth-button";
import { PasswordRules } from "@/components/shared/password-rules";
import { Icon } from "@/components/shared/icons";
import Link from "next/link";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { SignUpInput, signUpSchema } from "@/schemas/auth";
import { toast } from "sonner";
import { Field, FieldError, FieldGroup } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { createClient } from "@/lib/client";
import { useRouter } from "next/navigation";

export function SignupForm() {
  const router = useRouter();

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
    defaultValue: "",
  });

  async function onSubmit(data: SignUpInput) {
    const supabase = createClient();
    const fullName = `${data.firstName} ${data.lastName}`.trim();
    try {
      const { error } = await supabase.auth.signUp({
        email: data.email,
        password: data.password,
        options: {
          data: {
            full_name: fullName,
          },
        },
      });
      if (error) throw error;
      toast.success("Account created successfully!");
      router.push("/auth/signup-success");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "An error occurred");
    }
  }

  return (
    <form
      className="flex flex-col gap-4.5"
      onSubmit={handleSubmit(onSubmit)}
    >
      <FieldGroup>
        <div className="grid grid-cols-1 gap-3.25 sm:grid-cols-2">
          <Controller
            name="firstName"
            control={control} // Updated from form.control
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <TextField
                  {...field}
                  icon="user"
                  label="First name"
                  placeholder="Abrar"
                />
                {fieldState.invalid && (
                  <FieldError errors={[fieldState.error]} />
                )}
              </Field>
            )}
          />
          <Controller
            name="lastName"
            control={control} // Updated from form.control
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <TextField
                  {...field}
                  icon="user"
                  label="Last name"
                  placeholder="Ali"
                />
                {fieldState.invalid && (
                  <FieldError errors={[fieldState.error]} />
                )}
              </Field>
            )}
          />
        </div>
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
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
        {/* Password */}
        <Controller
          name="password"
          control={control} // Updated from form.control
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <TextField
                {...field}
                icon="lock"
                label="Password"
                placeholder="Enter your password"
                type="password"
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
        <PasswordRules password={password} />
      </FieldGroup>

      <label className="flex cursor-pointer items-start gap-2.25 text-[12px] leading-normal text-[#63726a] dark:text-[#8a9e93]">
        <input
          type="checkbox"
          required
          className="peer absolute h-px w-px opacity-0"
        />
        <span className="mt-0.5 grid h-4.25 w-4.25 shrink-0 place-items-center rounded-[5px] border border-[#cad5cf] bg-white peer-checked:border-[#2c8a5c] peer-checked:bg-[#2c8a5c] peer-checked:shadow-[inset_0_0_0_4px_white] dark:border-[#2a3a32] dark:bg-[#0f1f18]" />
        <span>
          I agree to the{" "}
          <button
            type="button"
            className="border-0 bg-transparent font-bold text-[#24754d] dark:text-[#8ed3ac]"
          >
            Terms of Service
          </button>{" "}
          and{" "}
          <button
            type="button"
            className="border-0 bg-transparent font-bold text-[#24754d] dark:text-[#8ed3ac]"
          >
            Privacy Policy
          </button>
          .
        </span>
      </label>

      <Field>
        <AuthButton type="submit">
          {isPending ? (
            <>
              <Spinner /> Creating...
            </>
          ) : (
            <>
              Create Account <Icon name="arrow" size={18} />
            </>
          )}
        </AuthButton>
      </Field>

      <p className="mt-px text-center text-[12px] text-[#75837c] dark:text-[#6b8475]">
        Already have an account?{" "}
        <Link
          href="/auth/login"
          type="button"
          className="border-0 bg-transparent font-bold text-[#24754d] dark:text-[#8ed3ac]"
        >
          Sign in
        </Link>
      </p>
    </form>
  );
}
