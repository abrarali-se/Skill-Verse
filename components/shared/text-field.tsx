"use client";

import { useState } from "react";
import type { ComponentProps } from "react";
import { Icon, type IconName } from "@/components/shared/icons";
import { cn } from "@/lib/utils/cn";

interface TextFieldProps extends ComponentProps<"input"> {
  label: string;
  icon: IconName;
  hint?: string;
}

export function TextField({
  label,
  type = "text",
  placeholder,
  icon,
  hint,
  className,
  id,
  name,
  ...props
}: TextFieldProps) {
  const [visible, setVisible] = useState(false);

  const isPassword = type === "password";

  // Controller gives us `name`, so we can use it as the id
  // if an explicit id wasn't provided.
  const inputId = id ?? name;

  return (
    <div className="flex flex-col gap-2">
      <label
        htmlFor={inputId}
        className="text-[12px] font-bold text-auth-label"
      >
        {label}
      </label>

      <div className="relative flex items-center">
        {/* Left icon */}
        <span className="pointer-events-none absolute left-3.75 z-1 grid place-items-center text-auth-subtle">
          <Icon name={icon} size={18} />
        </span>

        <input
          id={inputId}
          name={name}
          placeholder={placeholder}
          type={isPassword && visible ? "text" : type}
          className={cn(
            "h-12.5 w-full rounded-[11px]",
            "border border-auth-border",
            "bg-auth-surface",
            "py-0 pr-11.25 pl-11",
            "text-[13px] text-auth-input-foreground",
            "outline-none",
            "transition-all duration-160 ease-linear",
            "placeholder:text-auth-placeholder",

            "focus:border-auth-focus",
            "focus:shadow-[0_0_0_4px_var(--auth-focus-ring)]",

            "disabled:cursor-not-allowed",
            "disabled:opacity-50",

            "aria-invalid:border-red-500",
            "aria-invalid:focus:shadow-[0_0_0_4px_var(--auth-invalid-ring)]",


            className,
          )}
          {...props}
        />

        {/* Password visibility */}
        {isPassword && (
          <button
            type="button"
            aria-label={visible ? "Hide password" : "Show password"}
            className="absolute right-2.75 grid border-0 bg-transparent p-1.75 text-auth-subtle"
            onClick={() => setVisible((v) => !v)}
          >
            <Icon name={visible ? "eyeOff" : "eye"} size={18} />
          </button>
        )}
      </div>

      {hint && (
        <span className="text-[11px] text-auth-subtle">
          {hint}
        </span>
      )}
    </div>
  );
}