import { CheckCircle2, CircleAlert, Info, TriangleAlert } from "lucide-react";
import Link from "next/link";

export type AuthAlertTone = "error" | "warning" | "success" | "info";

const ICONS = {
  error: CircleAlert,
  warning: TriangleAlert,
  success: CheckCircle2,
  info: Info,
};

export interface AuthAlertProps {
  tone: AuthAlertTone;
  message: string;
  action?: { href: string; label: string };
}

export function AuthAlert({ tone, message, action }: AuthAlertProps) {
  const Icon = ICONS[tone];

  return (
    <div className="au-alert" data-tone={tone} role={tone === "error" || tone === "warning" ? "alert" : "status"} key={message}>
      <Icon size={17} />
      <p>
        {message}
        {action && <>{" "}<Link className="au-link" href={action.href}>{action.label}</Link></>}
      </p>
    </div>
  );
}
