"use client";

import { BackButton } from "@/components/shared/back-button";
import { AuthButton } from "@/components/shared/auth-button";
import { Icon } from "@/components/shared/icons";
import { useRouter } from "next/navigation";

export function VerifyLinkForm() {
    const router = useRouter();
    return (
        <>
            <BackButton onClick={() => { router.push("/auth/signup"); }} />
            <div className="flex flex-col gap-4.5">
                <div className="relative mx-auto grid h-19 w-19 place-items-center rounded-[22px] bg-[#e5f3eb] text-[#26764f] dark:bg-[#1a3a2a] dark:text-[#8ed3ac]">
                    <Icon name="mail" size={30} />
                    <i className="absolute -bottom-0.75 -right-0.75 grid h-6.25 w-6.25 place-items-center rounded-full border-[3px] border-[#fbfcfb] bg-[#31845a] not-italic text-[#ffffff] dark:border-[#0a1610]">
                        <Icon name="check" size={13} />
                    </i>
                </div>

                <div className="grid gap-2.25 rounded-xl bg-[#f5f8f6] p-[14px_16px] dark:bg-[#122a20]">
                    {[
                        "Open the email from Skill-Verse",
                        'Select "Verify email address"',
                        "Return here to complete your profile",
                    ].map((step, i) => (
                        <span key={step} className="flex items-center gap-2.25 text-[11px] text-[#66766e] dark:text-[#8a9e93]">
                            <b className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#e2f0e8] text-[9px] font-bold not-italic text-[#2b7752] dark:bg-[#1a3a2a] dark:text-[#8ed3ac]">
                                {i + 1}
                            </b>
                            {step}
                        </span>
                    ))}
                </div>

                <AuthButton onClick={() => {router.push('/aauth/login') }}>
                    I&apos;ve verified my email <Icon name="arrow" size={18} />
                </AuthButton>

                {/* <AuthButton variant="secondary">Resend verification email</AuthButton> */}

                <p className="text-center text-[12px] text-[#75837c] dark:text-[#6b8475]">
                    Wrong email?{" "}
                    <button type="button" onClick={() => { router.push("/auth/signup"); }} className="border-0 bg-transparent font-bold text-[#24754d] dark:text-[#8ed3ac]">
                        Change it
                    </button>
                </p>
            </div>
        </>
    );
}