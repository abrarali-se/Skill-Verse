"use client";

import { ArrowRight, Check, Mail } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { authErrorMessage } from "@/lib/auth-messages";
import { createClient } from "@/lib/client";

const RESEND_COOLDOWN = 30;

const STEPS = [
  "Open the email from Skill-Verse",
  "Select the verification link",
  "Come back and sign in",
];

export function VerifyLinkForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const email = searchParams?.get("email")?.trim().toLowerCase() ?? "";
  const [isResending, setIsResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;

    const timer = window.setTimeout(() => setCooldown((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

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
      setCooldown(RESEND_COOLDOWN);
      toast.success("Verification email sent. Check your inbox.");
    } catch (error) {
      toast.error(authErrorMessage(error, "We couldn't resend the verification email. Please try again."));
    } finally {
      setIsResending(false);
    }
  }

  return (
    <div className="au-verify">
      <div aria-hidden="true" className="au-verify-mark">
        <i />
        <span><Mail size={30} /></span>
        <b><Check size={13} strokeWidth={3} /></b>
      </div>

      {email && <p className="au-verify-email">Sent to <strong>{email}</strong></p>}

      <ol className="au-verify-steps">
        {STEPS.map((step, index) => (
          <li key={step} style={{ animationDelay: `${index * 80}ms` }}>
            <b>{index + 1}</b>
            {step}
          </li>
        ))}
      </ol>

      <div className="au-stack">
        <Button onClick={() => router.push("/login")}>
          I&apos;ve verified my email <ArrowRight size={16} />
        </Button>

        <Button
          type="button"
          variant="outline"
          onClick={() => void resendVerification()}
          disabled={isResending || cooldown > 0}
        >
          {isResending && <Spinner />}
          {isResending
            ? "Sending..."
            : cooldown > 0
              ? `Resend available in ${cooldown}s`
              : "Resend verification email"}
        </Button>
      </div>

      <p className="au-foot">
        Wrong email?{" "}
        <button type="button" className="au-link" onClick={() => router.push("/signup")}>
          Change it
        </button>
      </p>
    </div>
  );
}
