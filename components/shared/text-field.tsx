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
        className="text-[12px] font-bold text-[#273c32] dark:text-[#b9e4cc]"
      >
        {label}
      </label>

      <div className="relative flex items-center">
        {/* Left icon */}
        <span className="pointer-events-none absolute left-3.75 z-1 grid place-items-center text-[#809087] dark:text-[#5e7a6c]">
          <Icon name={icon} size={18} />
        </span>

        <input
          id={inputId}
          name={name}
          placeholder={placeholder}
          type={isPassword && visible ? "text" : type}
          className={cn(
            "h-12.5 w-full rounded-[11px]",
            "border border-[#dce4df]",
            "bg-white",
            "py-0 pr-11.25 pl-11",
            "text-[13px] text-[#1d2d25]",
            "outline-none",
            "transition-all duration-160 ease-linear",
            "placeholder:text-[#a9b4ae]",

            "focus:border-[#50a97a]",
            "focus:shadow-[0_0_0_4px_rgba(80,169,122,0.1)]",

            "disabled:cursor-not-allowed",
            "disabled:opacity-50",

            "aria-invalid:border-red-500",
            "aria-invalid:focus:shadow-[0_0_0_4px_rgba(239,68,68,0.1)]",

            "dark:border-[#2a3a32]",
            "dark:bg-[#0f1f18]",
            "dark:text-[#e2f0e8]",
            "dark:placeholder:text-[#4a6355]",
            "dark:focus:border-[#50a97a]",
            "dark:focus:shadow-[0_0_0_4px_rgba(80,169,122,0.15)]",

            className,
          )}
          {...props}
        />

        {/* Password visibility */}
        {isPassword && (
          <button
            type="button"
            aria-label={visible ? "Hide password" : "Show password"}
            className="absolute right-2.75 grid border-0 bg-transparent p-1.75 text-[#809087] dark:text-[#5e7a6c]"
            onClick={() => setVisible((v) => !v)}
          >
            <Icon name={visible ? "eyeOff" : "eye"} size={18} />
          </button>
        )}
      </div>

      {hint && (
        <span className="text-[11px] text-[#89958e] dark:text-[#5e7a6c]">
          {hint}
        </span>
      )}
    </div>
  );
}