"use client";

import { useState } from "react";
import { Icon, type IconName } from "@/components/shared/icons";

interface TextFieldProps {
    label: string;
    type?: string;
    placeholder: string;
    icon: IconName;
    hint?: string;
    defaultValue?: string;
    name?: string;
}

export function TextField({
    label,
    type = "text",
    placeholder,
    icon,
    hint,
    defaultValue,
    name,
}: TextFieldProps) {
    const [visible, setVisible] = useState(false);
    const isPassword = type === "password";

    return (
        <label className="flex flex-col gap-2">
            <span className="text-xs font-bold text-[#273c32] dark:text-[#b9e4cc]">
                {label}
            </span>
            <span className="relative flex items-center">
                <span className="absolute left-[15px] z-[1] grid place-items-center text-[#809087] dark:text-[#5e7a6c]">
                    <Icon name={icon} size={18} />
                </span>
                <input
                    name={name}
                    defaultValue={defaultValue}
                    placeholder={placeholder}
                    required
                    type={isPassword && visible ? "text" : type}
                    className="h-[50px] w-full rounded-[11px] border border-[#dce4df] bg-white py-0 pr-[45px] pl-[44px] text-[13px] text-[#1d2d25] outline-none transition-all duration-150 placeholder:text-[#a9b4ae] focus:border-[#50a97a] focus:shadow-[0_0_0_4px_rgba(80,169,122,0.1)] dark:border-[#2a3a32] dark:bg-[#0f1f18] dark:text-[#e2f0e8] dark:placeholder:text-[#4a6355] dark:focus:border-[#50a97a] dark:focus:shadow-[0_0_0_4px_rgba(80,169,122,0.15)]"
                />
                {isPassword && (
                    <button
                        aria-label={visible ? "Hide password" : "Show password"}
                        className="absolute right-[11px] grid bg-transparent p-[7px] text-[#809087] dark:text-[#5e7a6c]"
                        type="button"
                        onClick={() => setVisible((v) => !v)}
                    >
                        <Icon name={visible ? "eyeOff" : "eye"} size={18} />
                    </button>
                )}
            </span>
            {hint && (
                <span className="text-[11px] text-[#89958e] dark:text-[#5e7a6c]">
                    {hint}
                </span>
            )}
        </label>
    );
}