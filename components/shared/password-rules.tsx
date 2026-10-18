
"use client";

import { Icon } from "@/components/shared/icons";

interface PasswordRulesProps {
  password: string;
}

export function PasswordRules({
  password = "",
}: PasswordRulesProps) {
  const rules = [
    {
      text: "8+ characters",
      valid: password.length >= 8,
    },
    {
      text: "1 uppercase",
      valid: /[A-Z]/.test(password),
    },
    {
      text: "1 number",
      valid: /[0-9]/.test(password),
    },
    {
      text: "1 special character",
      valid: /[^A-Za-z0-9]/.test(password),
    },
  ];

  return (
    <div className="-mt-1.75 grid grid-cols-2 gap-x-3 gap-y-1.75">
      {rules.map((rule) => (
        <span
          key={rule.text}
          className={`flex items-center gap-1.5 text-[10px] ${
            rule.valid
              ? "text-auth-success"
              : "text-auth-rule-muted"
          }`}
        >
          <i
            className={`grid h-3.5 w-3.5 shrink-0 place-items-center rounded-full not-italic ${
              rule.valid
                ? "border border-auth-primary-soft-border bg-auth-primary-soft"
                : "border border-auth-rule-border"
            }`}
          >
            {rule.valid && (
              <Icon name="check" size={11} />
            )}
          </i>

          {rule.text}
        </span>
      ))}
    </div>
  );
}
