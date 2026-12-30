"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Cloud, GitCompare, BookOpen, FolderKanban, Activity } from "lucide-react";

const NAV_ITEMS = [
  { href: "/", label: "Advisor", icon: Cloud },
  { href: "/scenarios", label: "Saved Scenarios", icon: FolderKanban },
  { href: "/compare", label: "Compare", icon: GitCompare },
  { href: "/how-we-decide", label: "How We Decide", icon: BookOpen },
];

export function Navbar() {
  const pathname = usePathname();

  return (
    <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm group-hover:bg-indigo-700 transition-colors">
              <Cloud className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-bold tracking-tight text-slate-900">
                  CloudWise
                </span>
                <span className="hidden sm:inline-flex items-center rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700 ring-1 ring-inset ring-indigo-600/20">
                  ABES Cloud Rate Card
                </span>
              </div>
              <p className="text-[11px] text-slate-500 hidden md:block">
                Service Model, Cost &amp; Elasticity Advisor
              </p>
            </div>
          </Link>

          <nav className="flex items-center gap-1 sm:gap-2 overflow-x-auto">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs sm:text-sm font-medium whitespace-nowrap transition-colors ${
                    isActive
                      ? "bg-indigo-50 text-indigo-700"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
            <a
              href="/health"
              target="_blank"
              rel="noreferrer"
              className="hidden lg:inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-mono text-emerald-700 hover:bg-emerald-100 transition-colors"
              title="Health check JSON endpoint"
            >
              <Activity className="h-3.5 w-3.5" />
              /health
            </a>
          </nav>
        </div>
      </div>
    </header>
  );
}
