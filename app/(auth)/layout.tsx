import { Suspense } from "react";
import { AuthLayoutClient } from "./_components/auth-layout";
import "./auth.css";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={null}>
      <AuthLayoutClient>{children}</AuthLayoutClient>
    </Suspense>
  );
}


// import { Brand } from "@/components/shared/brand";
// import { StoryPanel } from "../(auth)/_components/story-panel";
// import { cn } from "@/lib/utils/cn";
// import { AuthHeading } from "@/components/shared/auth-heading";
// import { AUTH_SCREEN_META } from "@/types/auth";

// export default function AuthLayout({
//   children,
// }: {
//   children: React.ReactNode;
// }) {

//    const screen = "signup" 
//   const meta = AUTH_SCREEN_META[screen];

//   return (
//     <main className="grid min-h-svh lg:grid-cols-[minmax(390px,0.92fr)_minmax(0,1.08fr)] xl:grid-cols-[minmax(480px,0.92fr)_minmax(0,1.08fr)]">
//       {/* LEFT PANEL — Story/branding */}
//       <StoryPanel screen={screen} />

//       {/* RIGHT PANEL — Auth forms */}
//       <section className="relative flex min-h-svh items-center justify-center overflow-hidden bg-[#fbfcfb] px-4.75 py-13 sm:px-[7%] dark:bg-[#0a1610]">
//         <div
//           aria-hidden="true"
//           className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_100%_0%,rgba(155,215,181,0.13),transparent_26%)] dark:bg-[radial-gradient(circle_at_100%_0%,rgba(30,89,65,0.22),transparent_30%)]"
//         />

//         {/* Mobile header */}
//         <div className="fixed left-0 right-0 top-0 z-50 flex h-18 items-center justify-between border-b border-[#e8edea] bg-white/90 px-4.75 backdrop-blur-md sm:px-[7%] lg:hidden dark:border-[#1e3028] dark:bg-[#0a1610]/90">
//           <Brand />
//           <span className="text-[10px] font-bold uppercase tracking-[0.8px] text-[#89968f] dark:text-[#8a9e93]">
//             Member access
//           </span>
//         </div>

//         {/* Form card */}
//         <div
//           className={cn(
//             "relative z-10 w-full pt-23 lg:pt-0",
//             screen === "signup" ? "max-w-135" : "max-w-111.25",
//           )}
//         >
//           <AuthHeading
//             eyebrow={meta.eyebrow}
//             title={meta.title}
//             description={meta.description}
//           />
//           {children}
//         </div>
//       </section>
//     </main>
//   );
// }
