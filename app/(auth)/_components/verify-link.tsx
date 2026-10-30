"use client";

import { BackButton } from "@/components/shared/back-button";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Mail, Check, ArrowRight } from "lucide-react";

export function VerifyLinkForm() {
  const router = useRouter();

  const steps = [
    "Open the email from Skill-Verse",
    'Select "Verify email address"',
    "Return here to complete your profile",
  ];

  return (
    <div className="flex flex-col gap-6 w-full max-w-md mx-auto">
      <BackButton onClick={() => router.push("/auth/signup")} />
      <div className="relative mx-auto grid h-20 w-20 place-items-center rounded-[22px] bg-primary/10 text-primary">
        <Mail size={32} />
        <i className="absolute -bottom-1 -right-1 grid h-7 w-7 place-items-center rounded-full border-[3px] border-background bg-emerald-500 text-white not-italic">
          <Check size={14} strokeWidth={3} />
        </i>
      </div>
      <div className="text-center">
        <h2 className="text-xl font-bold tracking-tight">Check your email</h2>
        <p className="text-sm text-muted-foreground mt-1">
          We sent a verification link to your inbox.
        </p>
      </div>
      <div className="grid gap-3 rounded-xl bg-muted/50 p-4 border border-border/50">
        {steps.map((step, i) => (
          <div
            key={step}
            className="flex items-center gap-3 text-xs text-muted-foreground"
          >
            <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-primary/15 text-[10px] font-bold text-primary">
              {i + 1}
            </span>
            {step}
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-4 mt-2">
        <Button 
          onClick={() => router.push('/login')} 
          className="w-full gap-2"
        >
          I&apos;ve verified my email
          <ArrowRight size={16} />
        </Button>

        <p className="text-center text-xs text-muted-foreground">
          Wrong email?{" "}
          <button
            type="button"
            onClick={() => router.push("/auth/signup")}
            className="font-bold text-primary hover:underline"
          >
            Change it
          </button>
        </p>
      </div>
    </div>
  );
}