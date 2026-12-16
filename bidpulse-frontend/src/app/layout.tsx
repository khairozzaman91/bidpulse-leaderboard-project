import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { AppProvider } from "@/context/AppContext";
import Navbar from "@/components/layout/Navbar";
import AuthModal from "@/components/modals/AuthModal";
import SubmitBidModal from "@/components/modals/SubmitBidModal";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "bidpulse — Pay-to-Rank Product Launch & Deal Discovery",
  description:
    "Submit your product or deal URL, place a transparent USD bid, and rank live on Daily, Weekly, and All-Time leaderboards.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${inter.className} min-h-screen bg-[#F4F8FB] text-slate-900 antialiased`}
      >
        <AppProvider>
          <Navbar />
          <main>{children}</main>
          <AuthModal />
          <SubmitBidModal />
        </AppProvider>
      </body>
    </html>
  );
}