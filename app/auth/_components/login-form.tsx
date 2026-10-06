"use client";

import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { AuthButton } from "@/components/shared/auth-button";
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
      router.push(safeNextPath(next, "/protected"));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'An error occurred')
      
    }
  }

  async function handleWithGoogle() {
    const supabase = createClient();
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=/protected`,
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
        <label className="flex cursor-pointer items-center gap-2.25 text-[12px] leading-normal text-[#63726a] dark:text-[#8a9e93]">
          <input
            type="checkbox"
            className="peer absolute h-px w-px opacity-0"
          />
          <span className="grid h-4.25 w-4.25 shrink-0 place-items-center rounded-[5px] border border-[#cad5cf] bg-white peer-checked:border-[#2c8a5c] peer-checked:bg-[#2c8a5c] peer-checked:shadow-[inset_0_0_0_4px_white] dark:border-[#2a3a32] dark:bg-[#0f1f18]" />
          Remember me
        </label>
        <Link
          href="/auth/forgot-password"
          className="border-0 bg-transparent text-[12px] font-bold text-[#24754d] dark:text-[#8ed3ac]"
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

      <p className="mt-px text-center text-[12px] text-[#75837c] dark:text-[#6b8475]">
        New to Skill-Verse?{" "}
        <Link
          href="/auth/signup"
          className="border-0 bg-transparent font-bold text-[#24754d] dark:text-[#8ed3ac]"
        >
          Create account
        </Link>
      </p>
    </form>
  );
}
