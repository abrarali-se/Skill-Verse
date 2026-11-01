"use client";

import { BackButton } from "@/components/shared/back-button";
import { createClient } from "@/lib/client";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Mail, Check, ArrowRight } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Spinner } from "@/components/ui/spinner";

export function VerifyLinkForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const email = searchParams?.get("email")?.trim().toLowerCase() ?? "";
  const [isResending, setIsResending] = useState(false);

  const steps = [
    "Open the email from Skill-Verse",
    'Select "Verify email address"',
    "Return here to complete your profile",
  ];

  async function resendVerification() {
    if (!email) {
      toast.error("Please enter your email again.");
      router.push("/signup");
      return;
    }

    setIsResending(true);
    try {
      const { error } = await createClient().auth.resend({
        type: "signup",
        email,
      });
      if (error) throw error;
      toast.success("Verification email sent. Check your inbox.");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to resend the verification email.",
      );
    } finally {
      setIsResending(false);
    }
  }

  return (
    <div className="auth-verify-content flex w-full max-w-md flex-col gap-6 mx-auto">
      <BackButton onClick={() => router.push("/signup")} />
      <div className="relative mx-auto grid h-20 w-20 place-items-center rounded-[22px] bg-primary/10 text-primary">
        <Mail size={32} />
        <i className="absolute -bottom-1 -right-1 grid h-7 w-7 place-items-center rounded-full border-[3px] border-background bg-emerald-500 text-white not-italic">
          <Check size={14} strokeWidth={3} />
        </i>
      </div>
      <div className="auth-verify-steps">
        {steps.map((step, i) => (
          <div
            key={step}
            className="auth-verify-step"
          >
            <span>
              {i + 1}
            </span>
            {step}
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-4 mt-2">
        <Button 
          onClick={() => router.push("/login")}
          className="w-full gap-2"
        >
          I&apos;ve verified my email
          <ArrowRight size={16} />
        </Button>

        <Button
          type="button"
          variant="outline"
          onClick={() => void resendVerification()}
          disabled={isResending}
          className="w-full gap-2"
        >
          {isResending && <Spinner />}
          {isResending ? "Sending..." : "Resend verification email"}
        </Button>

        <p className="text-center text-xs text-muted-foreground">
          Wrong email?{" "}
          <button
            type="button"
            onClick={() => router.push("/signup")}
            className="font-bold text-primary hover:underline"
          >
            Change it
          </button>
        </p>
      </div>
    </div>
  );
}