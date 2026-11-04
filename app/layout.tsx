import type { Metadata } from "next";
import localFont from "next/font/local";
import { ThemeProvider } from "@/providers/theme-provider";
import "./globals.css";
import { cn } from "@/lib/utils";
import { Toaster } from "@/components/ui/sonner"
import { appThemeBootScript } from "@/lib/theme/themes";

const inter = localFont({
  src: "./fonts/inter-latin.woff2",
  weight: "100 900",
  variable: "--font-sans",
});

const dmSans = localFont({
  src: "./fonts/dm-sans-latin.woff2",
  weight: "400 700",
  variable: "--font-body",
});

const manrope = localFont({
  src: "./fonts/manrope-latin.woff2",
  weight: "600 800",
  variable: "--font-heading",
});

export const metadata: Metadata = {
  title: "Skill-Verse",
  description: "A Unified Learning Ecosystem for IT/CS Graduates",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning className={cn("font-sans", inter.variable)}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: appThemeBootScript }} />
      </head>
      <body className={`${dmSans.variable} ${manrope.variable} font-body antialiased `}>
        <ThemeProvider
            attribute="class"
            defaultTheme="system"
            enableSystem
            disableTransitionOnChange
          >
        {children}
        <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}