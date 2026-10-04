"use client";

import { BackButton } from "@/components/shared/back-button";
import { Icon } from "@/components/shared/icons";
import type { AuthScreen } from "@/types/auth";

interface VerifyMethodProps {
    goTo: (screen: AuthScreen) => void;
}

export function VerifyMethod({ goTo }: VerifyMethodProps) {
    return (
        <>
            <BackButton onClick={() => goTo("signup")} />
            <div className="flex flex-col gap-[18px]">
                {/* OTP option */}
                <button
                    type="button"
                    onClick={() => goTo("verify-otp")}
                    className="grid w-full grid-cols-[auto_1fr_auto] items-center gap-[14px] rounded-[13px] border border-[#dce4df] bg-white p-[15px] text-left text-[#273c32] transition-all duration-150 hover:-translate-y-px hover:border-[#79b595] hover:shadow-[0_6px_18px_rgba(31,100,65,0.09)] dark:border-[#2a3a32] dark:bg-[#0f1f18] dark:text-[#b9e4cc] dark:hover:border-[#50a97a]"
                >
                    <span className="grid h-[42px] w-[42px] place-items-center rounded-[11px] bg-[#e9f5ee] text-[#2d7d55] dark:bg-[#1a3a2a] dark:text-[#8ed3ac]">
                        <Icon name="lock" size={20} />
                    </span>
                    <span className="grid gap-1">
                        <strong className="text-[13px] font-bold">Verification code</strong>
                        <small className="text-[11px] text-[#7f8d85] dark:text-[#5e7a6c]">
                            Receive a 6-digit code by email
                        </small>
                    </span>
                    <Icon name="arrow" size={18} className="text-[#7d8d84] dark:text-[#5e7a6c]" />
                </button>

                {/* Link option */}
                <button
                    type="button"
                    onClick={() => goTo("verify-link")}
                    className="grid w-full grid-cols-[auto_1fr_auto] items-center gap-[14px] rounded-[13px] border border-[#dce4df] bg-white p-[15px] text-left text-[#273c32] transition-all duration-150 hover:-translate-y-px hover:border-[#79b595] hover:shadow-[0_6px_18px_rgba(31,100,65,0.09)] dark:border-[#2a3a32] dark:bg-[#0f1f18] dark:text-[#b9e4cc] dark:hover:border-[#50a97a]"
                >
                    <span className="grid h-[42px] w-[42px] place-items-center rounded-[11px] bg-[#e9f5ee] text-[#2d7d55] dark:bg-[#1a3a2a] dark:text-[#8ed3ac]">
                        <Icon name="mail" size={20} />
                    </span>
                    <span className="grid gap-1">
                        <strong className="text-[13px] font-bold">Email verification link</strong>
                        <small className="text-[11px] text-[#7f8d85] dark:text-[#5e7a6c]">
                            Open a secure link from your inbox
                        </small>
                    </span>
                    <Icon name="arrow" size={18} className="text-[#7d8d84] dark:text-[#5e7a6c]" />
                </button>

                <div className="flex items-center gap-[11px] rounded-[10px] bg-[#f0f6f2] p-[12px_14px] text-[11px] leading-relaxed text-[#68776f] dark:bg-[#122a20] dark:text-[#8a9e93]">
                    <span className="text-[#39815b] dark:text-[#8ed3ac]">
                        <Icon name="lock" size={17} />
                    </span>
                    Both methods expire after 15 minutes.
                </div>
            </div>
        </>
    );
}