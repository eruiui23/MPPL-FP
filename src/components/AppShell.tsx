"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Anchor,
  BarChart3,
  Briefcase,
  ClipboardCheck,
  GraduationCap,
  Lock,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Users,
  Wifi,
  WifiOff,
} from "lucide-react";
import { useApp } from "./AppContext";

const NAV_ITEMS = [
  { href: "/", label: "Beranda & Demo", icon: Anchor },
  { href: "/dashboard", label: "Dashboard MOV", icon: BarChart3 },
  { href: "/kompetensi", label: "Kompetensi & CSV", icon: GraduationCap },
  { href: "/demand-pool", label: "Demand Pool (k≥5)", icon: Lock },
  { href: "/lowongan", label: "Lowongan & Matching", icon: Briefcase },
  { href: "/sertifikasi", label: "Sertifikasi K3/BKI", icon: ShieldCheck },
  { href: "/tracer", label: "Tracer Study", icon: ClipboardCheck },
  { href: "/audit", label: "Audit & NIB", icon: Users },
];

const ROLE_BADGE: Record<string, string> = {
  LULUSAN: "bg-sky-100 text-sky-900 border-sky-300",
  SEKOLAH: "bg-emerald-100 text-emerald-900 border-emerald-300",
  GALANGAN: "bg-amber-100 text-amber-900 border-amber-300",
  PELABUHAN: "bg-indigo-100 text-indigo-900 border-indigo-300",
  LSP_BKI: "bg-teal-100 text-teal-900 border-teal-300",
  DISNAKER: "bg-purple-100 text-purple-900 border-purple-300",
  ADMIN: "bg-rose-100 text-rose-900 border-rose-300",
};

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const {
    user,
    accounts,
    switchRole,
    resetDemo,
    isOffline,
    simulatedOffline,
    setSimulatedOffline,
    offlineQueue,
    syncOfflineQueue,
    toast,
  } = useApp();

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {/* Top Navbar */}
      <header className="no-print bg-navy text-white shadow-md sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="bg-tealmar p-2 rounded-lg">
              <Anchor className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="font-bold tracking-tight text-base leading-tight">
                MaritimTerampil <span className="text-sky-300 text-xs font-normal">v1.0 Pilot</span>
              </div>
              <div className="text-[11px] text-slate-300">
                Surabaya • Gresik • Batam — PWA Offline-First & k-Anonymity
              </div>
            </div>
          </div>

          {/* Right Controls: Offline Sim + Role Switcher + Reset */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Offline Toggle */}
            <button
              type="button"
              onClick={() => setSimulatedOffline(!simulatedOffline)}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold border transition ${
                isOffline
                  ? "bg-amber-500 text-slate-950 border-amber-300"
                  : "bg-navy-light text-emerald-200 border-slate-500 hover:bg-slate-700"
              }`}
              title="Simulasikan jaringan dermaga/pesisir terputus (FR-06)"
            >
              {isOffline ? <WifiOff className="w-3.5 h-3.5" /> : <Wifi className="w-3.5 h-3.5" />}
              {isOffline ? "Mode Offline (Simulasi)" : "Online"}
            </button>

            {offlineQueue.length > 0 && (
              <button
                type="button"
                onClick={syncOfflineQueue}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold bg-emerald-500 text-white hover:bg-emerald-600 transition"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Sinkronkan ({offlineQueue.length})
              </button>
            )}

            {/* Quick Role Switcher */}
            <div className="flex items-center gap-1.5 bg-navy-dark/80 px-2.5 py-1 rounded-md border border-slate-600">
              <span className="text-[11px] text-sky-300 font-medium hidden sm:inline">Peran Demo:</span>
              <select
                aria-label="Pilih Peran Demo"
                value={user?.id || ""}
                onChange={(e) => switchRole(Number(e.target.value))}
                className="bg-transparent text-white text-xs font-semibold focus:outline-none cursor-pointer max-w-[230px]"
              >
                {accounts.map((acc) => (
                  <option key={acc.id} value={acc.id} className="text-slate-900">
                    [{acc.role}] {acc.name}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={resetDemo}
              className="flex items-center gap-1 px-2 py-1.5 rounded-md text-xs bg-slate-700 hover:bg-slate-600 text-slate-200 transition"
              title="Reset seluruh data SQLite ke kondisi seed awal"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Reset</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav className="bg-navy-dark border-t border-slate-700/70">
          <div className="max-w-7xl mx-auto px-4 flex overflow-x-auto gap-1 py-1.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition ${
                    active
                      ? "bg-tealmar text-white shadow-sm"
                      : "text-slate-300 hover:bg-navy-light hover:text-white"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {item.label}
                </Link>
              );
            })}
          </div>
        </nav>
      </header>

      {/* Active Role Context Strip */}
      {user && (
        <div className="no-print bg-white border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`px-2 py-0.5 rounded border font-bold ${ROLE_BADGE[user.role] || ""}`}>
                {user.role}
              </span>
              <span className="font-semibold text-slate-800">{user.name}</span>
              <span className="text-slate-500">• {user.institution_name} ({user.city})</span>
            </div>
            <div className="text-slate-500 flex items-center gap-3">
              <span>UU PDP No. 27/2022</span>
              <span>•</span>
              <span>Safe Harbor & k-Anonymity ≥ 5</span>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div className="no-print fixed bottom-4 right-4 z-50 max-w-md bg-navy text-white px-4 py-3 rounded-lg shadow-xl border-l-4 border-tealmar text-xs font-medium">
          {toast}
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-6">{children}</main>

      <footer className="no-print bg-white border-t border-slate-200 py-3 text-center text-xs text-slate-500">
        MaritimTerampil (Varian N) — Next.js + SQLite + PWA Offline-First • Acuan: Marchewka ITPM 5th Ed.
      </footer>
    </div>
  );
}
