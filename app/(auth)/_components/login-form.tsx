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
import { useRouter } from "next/navigation";

export default function LoginForm() {
  const router = useRouter();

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
      if (error) throw error;
      toast.success("login in successfully!");
      const next = new URLSearchParams(window.location.search).get("next");
      router.push(safeNextPath(next, "/skill-swap"));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'An error occurred')
      
    }
  }

  async function handleWithGoogle() {
    const supabase = createClient();
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=/skill-swap`,
        skipBrowserRedirect: false,
      },
    });
  }

  return (
    <form
      className="flex flex-col gap-4.5"
      onSubmit={handleSubmit(onSubmit)} // Updated from form.handleSubmit
    >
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
        <span className="bg-linear-to-br from-[#4285f4] via-[#ea4335] via-65% to-[#34a853] bg-clip-text font-sans text-[17px] font-bold text-transparent">
          G
        </span>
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
