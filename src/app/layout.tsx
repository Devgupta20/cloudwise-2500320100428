import type { Metadata } from "next";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { HACKATHON_IDENTITY } from "@/config/cloudwise.config";
import "./globals.css";

export const metadata: Metadata = {
  title: "CloudWise · Cloud Service Model & Cost Advisor",
  description:
    "ABES Cloud Hackathon 2026 (Problem 2) — Service model recommendation, 30-day ABES Cloud rate card cost comparison, and 24-hour elasticity simulator.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col bg-slate-50 text-slate-900 antialiased">
        <Navbar />
        <main className="flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
          {children}
        </main>
        <footer className="no-print border-t border-slate-200 bg-white">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
            <p>
              <strong className="font-semibold text-slate-700">
                {HACKATHON_IDENTITY.appName}
              </strong>{" "}
              · Built by {HACKATHON_IDENTITY.studentName} (Roll No.{" "}
              {HACKATHON_IDENTITY.rollNo}, {HACKATHON_IDENTITY.section}) ·
              Problem {HACKATHON_IDENTITY.problem}
            </p>
            <div className="flex items-center gap-4">
              <span>Simulated ABES Cloud pricing (zero real charges)</span>
              <Link
                href="/health"
                className="font-mono text-indigo-600 hover:underline"
              >
                GET /health
              </Link>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
