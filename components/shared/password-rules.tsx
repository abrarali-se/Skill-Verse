"use client";

import { Check } from "lucide-react";


interface PasswordRulesProps {
  password: string;
}

const STRENGTH = ["Too weak", "Weak", "Fair", "Good", "Strong"];

export function PasswordRules({ password = "" }: PasswordRulesProps) {
  const rules = [
    { text: "8+ characters", valid: password.length >= 8 },
    { text: "1 uppercase", valid: /[A-Z]/.test(password) },
    { text: "1 number", valid: /[0-9]/.test(password) },
    { text: "1 special character", valid: /[^A-Za-z0-9]/.test(password) },
  ];
  const score = rules.filter((rule) => rule.valid).length;

  return (
    <div className="au-rules" data-score={score}>
      <div className="au-strength" role="status" aria-live="polite">
        <div aria-hidden="true">
          {rules.map((rule, index) => (
            <i key={rule.text} data-on={index < score} />
          ))}
        </div>
        <span>{password ? STRENGTH[score] : "Password strength"}</span>
      </div>
      <ul>
        {rules.map((rule) => (
          <li key={rule.text} data-valid={rule.valid}>
            <i><Check size={10} strokeWidth={3.5} /></i>
            {rule.text}
          </li>
        ))}
      </ul>
    </div>
  );
}
