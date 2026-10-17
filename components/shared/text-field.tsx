"use client";

import { forwardRef, useId, useState } from "react";
import type { ComponentProps } from "react";
import { Input } from "@/components/ui/input";
import { Icon, type IconName } from "@/components/shared/icons";
import { cn } from "@/lib/utils/cn";

export interface TextFieldProps extends ComponentProps<typeof Input> {
  label?: string;
  hint?: string;
  icon?: IconName;
  iconPosition?: "left" | "right";
}

export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(
  function TextField(
    {
      label,
      hint,
      icon,
      iconPosition = "left",
      type = "text",
      className,
      id,
      name,
      ...props
    },
    ref,
  ) {
    const [visible, setVisible] = useState(false);
    const generatedId = useId();

    const inputId = id ?? name ?? generatedId;
    const isPassword = type === "password";

    const hasLeftIcon = !!icon && iconPosition === "left";
    const hasRightIcon = !!icon && iconPosition === "right";

    return (
      <div className="flex flex-col gap-2">
        {label && (
          <label
            htmlFor={inputId}
            className="text-[12px] font-bold text-auth-label"
          >
            {label}
          </label>
        )}

        <div className="relative flex items-center">
          {hasLeftIcon && (
            <span className="pointer-events-none absolute left-3.75 z-1 grid place-items-center text-auth-subtle">
              <Icon name={icon} size={18} />
            </span>
          )}

          <Input
            {...props}
            ref={ref}
            id={inputId}
            name={name}
            type={isPassword && visible ? "text" : type}
            className={cn(
              // override shadcn defaults
              "h-12.5 rounded-[11px] shadow-none",
              "border-auth-border bg-auth-surface",
              "text-[13px] md:text-[13px] text-auth-input-foreground",
              "transition-all duration-160 ease-linear",
              "placeholder:text-auth-placeholder",
              "focus-visible:ring-0 focus-visible:border-auth-focus",
              "focus-visible:shadow-[0_0_0_4px_var(--auth-focus-ring)]",
              "aria-invalid:border-red-500 aria-invalid:ring-0",
              "aria-invalid:focus-visible:shadow-[0_0_0_4px_var(--auth-invalid-ring)]",

              // padding based on icon placement
              hasLeftIcon ? "pl-11" : "pl-3.75",
              isPassword
                ? hasRightIcon
                  ? "pr-20"
                  : "pr-11.25"
                : hasRightIcon
                  ? "pr-11"
                  : "pr-3.75",

              className,
            )}
          />

          {hasRightIcon && (
            <span
              className={cn(
                "pointer-events-none absolute z-1 grid place-items-center text-auth-subtle",
                isPassword ? "right-11" : "right-3.75",
              )}
            >
              <Icon name={icon} size={18} />
            </span>
          )}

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

        {hint && <span className="text-[11px] text-auth-subtle">{hint}</span>}
      </div>
    );
  },
);