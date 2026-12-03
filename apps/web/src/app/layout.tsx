import "@/lib/request-scope";
import type { Metadata } from "next";
import { Fraunces, Outfit } from "next/font/google";
import { SessionFromUrl } from "@/components/auth/session-from-url";
import { Toaster } from "@/components/ui/toaster";
import "./globals.css";

const outfit = Outfit({ subsets: ["latin"], variable: "--font-outfit" });
const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-fraunces" });

export const metadata: Metadata = {
  title: { default: "Chatflow", template: "%s · Chatflow" },
  description: "Multi-tenant WhatsApp Business messaging for teams in Kenya, Africa, and abroad.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${outfit.variable} ${fraunces.variable} antialiased`}>
        {children}
        <SessionFromUrl />
        <Toaster />
      </body>
    </html>
  );
}
