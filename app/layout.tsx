import type { Metadata } from "next";
import { DM_Sans, Manrope } from "next/font/google";
import { ThemeInitializer } from "@/components/shared/theme-toggle";
import "./globals.css";

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-body",
  weight: ["400", "500", "600", "700"],
});

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-heading",
  weight: ["600", "700", "800"],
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
    <html lang="en" suppressHydrationWarning>
      <body className={`${dmSans.variable} ${manrope.variable} font-body antialiased`}>
        <ThemeInitializer />
        {children}
      </body>
    </html>
  );
}