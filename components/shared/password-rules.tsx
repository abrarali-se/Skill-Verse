"use client";

import { Check } from "lucide-react";

import { cn } from "@/lib/utils";

interface PasswordRulesProps {
  password: string;
}

const STRENGTH = ["Too weak", "Weak", "Fair", "Good", "Strong"];
const METER = ["", "bg-(--danger)", "bg-(--warning)", "bg-(--warning)", "bg-(--success)"];

export function getPasswordRules(password: string) {
  return [
    { text: "8+ characters", valid: password.length >= 8 },
    { text: "1 uppercase", valid: /[A-Z]/.test(password) },
    { text: "1 number", valid: /[0-9]/.test(password) },
    { text: "1 special character", valid: /[^A-Za-z0-9]/.test(password) },
  ];
}

export function PasswordRules({ password = "" }: PasswordRulesProps) {
  const rules = getPasswordRules(password);
  const score = rules.filter((rule) => rule.valid).length;

  return (
    <div className="grid gap-2.5">
      <div className="flex items-center gap-2.5" role="status" aria-live="polite">
        <div aria-hidden="true" className="grid flex-1 grid-cols-4 gap-1">
          {rules.map((rule, index) => (
            <i
              className={cn("h-1 rounded-full transition-colors duration-200", index < score ? METER[score] : "bg-(--surface-3)")}
              key={rule.text}
            />
          ))}
        </div>
        <span className="min-w-22 text-right text-[12.5px] font-semibold text-(--text-muted)">
          {password ? STRENGTH[score] : "Strength"}
        </span>
      </div>
      <ul className="grid gap-x-3 gap-y-1.5 min-[420px]:grid-cols-2">
        {rules.map((rule) => (
          <li
            className={cn(
              "flex items-center gap-1.5 text-[12.5px] transition-colors duration-150",
              rule.valid ? "text-(--text)" : "text-(--text-muted)",
            )}
            key={rule.text}
          >
            <i
              className={cn(
                "grid size-4 shrink-0 place-items-center rounded-full border transition-colors duration-150",
                rule.valid ? "border-(--success) bg-(--success) text-(--on-status)" : "border-(--line-strong) text-transparent",
              )}
            >
              <Check size={10} strokeWidth={3.5} />
            </i>
            {rule.text}
          </li>
        ))}
      </ul>
    </div>
  );
}
