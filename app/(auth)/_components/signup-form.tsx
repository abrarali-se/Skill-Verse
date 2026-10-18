"use client";

import { TextField } from "@/components/shared/text-field";
import { AuthButton } from "@/components/shared/auth-button";
import { AuthCheckbox } from "@/components/shared/auth-checkbox";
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
import { Divider } from "@/components/shared/divider";
import { GoogleIcon } from "@/components/shared/google-icon";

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
        if (status.providers?.includes("google") && !status.providers.includes("email")) {
          throw new Error("This email already has a Google account. Continue with Google or sign in.");
        }
        throw new Error("An account with this email already exists. Please sign in.");
      }

      const { data: authData, error } = await supabase.auth.signUp({
        email: data.email,
        password: data.password,
        options: {
          emailRedirectTo: `${window.location.origin}/confirm?next=${encodeURIComponent("/profile/complete")}`,
          data: {
            full_name: fullName,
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
    <form
      className="flex flex-col gap-4.5"
      onSubmit={handleSubmit(onSubmit)}
    >
      <FieldGroup>
        <div className="grid grid-cols-1 gap-3.25 sm:grid-cols-2">
          <Controller
            name="firstName"
            control={control} 
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <TextField
                  {...field}
                  label="First name"
                  icon="user"
                  iconPosition="left"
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
            control={control} 
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <TextField
                  {...field}
                  label="Last name"
                  icon="user"
                  iconPosition="left"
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
          control={control} 
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <TextField
                {...field}
                label="Email address"
                icon="mail"
                iconPosition="left"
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
        <PasswordRules password={password} />
      </FieldGroup>

      <AuthCheckbox id="accept-terms" required alignTop>
          I agree to the{" "}
          <button
            type="button"
            className="border-0 bg-transparent font-bold text-auth-link"
          >
            Terms of Service
          </button>{" "}
          and{" "}
          <button
            type="button"
            className="border-0 bg-transparent font-bold text-auth-link"
          >
            Privacy Policy
          </button>
          .
      </AuthCheckbox>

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

      <Divider />

      <AuthButton variant="secondary" type="button" onClick={handleWithGoogle}>
        <GoogleIcon />
        Continue with Google
      </AuthButton>

      <p className="mt-px text-center text-[12px] text-auth-muted">
        Already have an account?{" "}
        <Link
          href="/auth/login"
          type="button"
          className="border-0 bg-transparent font-bold text-auth-link"
        >
          Sign in
        </Link>
      </p>
    </form>
  );
}
