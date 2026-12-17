"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Anchor,
  BarChart3,
  Briefcase,
  Building2,
  ChevronRight,
  ClipboardCheck,
  GraduationCap,
  Lock,
  Menu,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";
import { useApp, DemoUser } from "./AppContext";

type Role = DemoUser["role"];

interface NavItem {
  href: string;
  label: string;
  group: "Utama" | "Operasional" | "Tata Kelola";
  icon: React.ComponentType<{ className?: string }>;
  roles: Role[];
}

const NAV_ITEMS: NavItem[] = [
  {
    href: "/",
    label: "Ringkasan",
    group: "Utama",
    icon: Anchor,
    roles: ["LULUSAN", "SEKOLAH", "GALANGAN", "PELABUHAN", "LSP_BKI", "DISNAKER", "ADMIN"],
  },
  {
    href: "/dashboard",
    label: "Analitik & Kesenjangan",
    group: "Utama",
    icon: BarChart3,
    roles: ["SEKOLAH", "LSP_BKI", "DISNAKER", "ADMIN"],
  },
  {
    href: "/kompetensi",
    label: "Kompetensi Lulusan",
    group: "Operasional",
    icon: GraduationCap,
    roles: ["LULUSAN", "SEKOLAH", "GALANGAN", "PELABUHAN", "LSP_BKI", "ADMIN"],
  },
  {
    href: "/demand-pool",
    label: "Proyeksi Tenaga Kerja",
    group: "Operasional",
    icon: Lock,
    roles: ["GALANGAN", "PELABUHAN", "DISNAKER", "ADMIN"],
  },
  {
    href: "/lowongan",
    label: "Lowongan & Magang",
    group: "Operasional",
    icon: Briefcase,
    roles: ["LULUSAN", "SEKOLAH", "GALANGAN", "PELABUHAN", "ADMIN"],
  },
  {
    href: "/sertifikasi",
    label: "Sertifikasi K3 & BKI",
    group: "Operasional",
    icon: ShieldCheck,
    roles: ["LULUSAN", "SEKOLAH", "LSP_BKI"],
  },
  {
    href: "/tracer",
    label: "Tracer Study",
    group: "Operasional",
    icon: ClipboardCheck,
    roles: ["LULUSAN", "SEKOLAH", "GALANGAN", "PELABUHAN", "ADMIN"],
  },
  {
    href: "/audit",
    label: "Mitra & Log Aktivitas",
    group: "Tata Kelola",
    icon: Building2,
    roles: ["DISNAKER", "ADMIN"],
  },
];

const DEFAULT_ROUTE_BY_ROLE: Record<Role, string> = {
  LULUSAN: "/lowongan",
  SEKOLAH: "/kompetensi",
  GALANGAN: "/demand-pool",
  PELABUHAN: "/demand-pool",
  LSP_BKI: "/sertifikasi",
  DISNAKER: "/dashboard",
  ADMIN: "/audit",
};

const ROLE_LABEL: Record<Role, string> = {
  LULUSAN: "Lulusan / Talenta",
  SEKOLAH: "SMK & Kampus Vokasi",
  GALANGAN: "Galangan Kapal",
  PELABUHAN: "Operator Pelabuhan",
  LSP_BKI: "LSP & BKI",
  DISNAKER: "Dinas Tenaga Kerja",
  ADMIN: "Sekretariat Konsorsium",
};

const ROLE_DOT: Record<Role, string> = {
  LULUSAN: "bg-sky-500",
  SEKOLAH: "bg-emerald-500",
  GALANGAN: "bg-amber-500",
  PELABUHAN: "bg-indigo-500",
  LSP_BKI: "bg-teal-500",
  DISNAKER: "bg-violet-500",
  ADMIN: "bg-rose-500",
};

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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

  const visibleNav = user
    ? NAV_ITEMS.filter((item) => item.roles.includes(user.role))
    : NAV_ITEMS;

  const isCurrentRouteAllowed =
    !user || visibleNav.some((item) => item.href === pathname);

  const currentNav = visibleNav.find((i) => i.href === pathname);

  const handleRoleChange = async (newUserId: number) => {
    const targetAcc = accounts.find((a) => a.id === newUserId);
    await switchRole(newUserId);
    setMobileMenuOpen(false);
    if (targetAcc) {
      const nextAllowed = NAV_ITEMS.filter((i) => i.roles.includes(targetAcc.role)).map(
        (i) => i.href
      );
      if (pathname !== "/" && !nextAllowed.includes(pathname)) {
        router.push(DEFAULT_ROUTE_BY_ROLE[targetAcc.role]);
      }
    }
  };

  const groups: Array<"Utama" | "Operasional" | "Tata Kelola"> = ["Utama", "Operasional", "Tata Kelola"];

  const renderSidebarNav = () => (
    <div className="flex flex-col h-full">
      {/* Brand */}
      <div className="px-5 py-5 border-b border-slate-200/80 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5 group" onClick={() => setMobileMenuOpen(false)}>
          <div className="w-9 h-9 rounded-lg bg-navy flex items-center justify-center shadow-sm group-hover:bg-navy-light transition">
            <Anchor className="w-4 h-4 text-white" />
          </div>
          <div>
            <div className="text-[15px] font-bold tracking-tight text-navy leading-none">
              MaritimTerampil
            </div>
            <div className="text-[11px] text-slate-500 mt-1">
              Koridor Surabaya · Gresik · Batam
            </div>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden p-1.5 text-slate-500 hover:text-slate-800"
          aria-label="Tutup menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Grouped Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {groups.map((grp) => {
          const items = visibleNav.filter((i) => i.group === grp);
          if (items.length === 0) return null;
          return (
            <div key={grp} className="space-y-1">
              <div className="px-2.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                {grp}
              </div>
              {items.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] font-medium transition ${
                      active
                        ? "bg-navy text-white shadow-sm"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                    }`}
                  >
                    <Icon className={`w-4 h-4 ${active ? "text-teal-300" : "text-slate-400"}`} />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          );
        })}
      </nav>

      {/* Account / Role Switcher Footer */}
      <div className="p-3.5 border-t border-slate-200/80 bg-slate-50/70 space-y-2.5">
        {user && (
          <div className="px-1">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
              <span className={`w-2 h-2 rounded-full ${ROLE_DOT[user.role]}`} />
              {ROLE_LABEL[user.role]}
            </div>
            <div className="text-xs font-semibold text-slate-900 truncate mt-0.5">{user.name}</div>
            <div className="text-[11px] text-slate-500 truncate">
              {user.institution_name} · {user.city}
            </div>
          </div>
        )}

        <div>
          <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1 px-1">
            Ganti Akun Aktif
          </label>
          <select
            aria-label="Ganti Akun Aktif"
            value={user?.id || ""}
            onChange={(e) => handleRoleChange(Number(e.target.value))}
            className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-navy/20 focus:border-navy cursor-pointer"
          >
            {accounts.map((acc) => (
              <option key={acc.id} value={acc.id}>
                {ROLE_LABEL[acc.role]} — {acc.name.split(" (")[0]}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-canvas text-slate-900">
      {/* Desktop Left Sidebar */}
      <aside className="no-print hidden lg:block w-64 shrink-0 bg-white border-r border-slate-200/90 sticky top-0 h-screen">
        {renderSidebarNav()}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-white h-full shadow-2xl z-10">
            {renderSidebarNav()}
          </aside>
        </div>
      )}

      {/* Right Workspace Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Clean Top Workspace Header */}
        <header className="no-print sticky top-0 z-20 bg-white/90 backdrop-blur border-b border-slate-200/80">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden p-1.5 -ml-1.5 rounded-md text-slate-600 hover:bg-slate-100"
                aria-label="Buka navigasi"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="flex items-center gap-1.5 text-xs text-slate-500 truncate">
                <span className="hidden sm:inline font-medium text-slate-400">MaritimTerampil</span>
                <ChevronRight className="w-3.5 h-3.5 text-slate-300 hidden sm:inline" />
                <span className="font-semibold text-slate-800 truncate">
                  {currentNav?.label || "Portal Ekosistem"}
                </span>
              </div>
            </div>

            {/* Utility Controls */}
            <div className="flex items-center gap-2">
              {offlineQueue.length > 0 && (
                <button
                  type="button"
                  onClick={syncOfflineQueue}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-tealmar text-white hover:bg-teal-800 transition shadow-sm"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Sinkronkan ({offlineQueue.length})
                </button>
              )}

              <button
                type="button"
                onClick={() => setSimulatedOffline(!simulatedOffline)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition ${
                  isOffline
                    ? "bg-amber-50 text-amber-900 border-amber-300"
                    : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                }`}
                title="Ubah status jaringan untuk menguji penyimpanan offline"
              >
                {isOffline ? (
                  <WifiOff className="w-3.5 h-3.5 text-amber-600" />
                ) : (
                  <Wifi className="w-3.5 h-3.5 text-emerald-600" />
                )}
                <span className="hidden sm:inline">{isOffline ? "Offline" : "Terhubung"}</span>
              </button>

              <button
                type="button"
                onClick={resetDemo}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-500 hover:text-slate-800 hover:bg-slate-100 border border-transparent hover:border-slate-200 transition"
                title="Kembalikan data awal"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Reset Data</span>
              </button>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
          {isCurrentRouteAllowed ? (
            children
          ) : (
            <div className="max-w-md mx-auto mt-12 bg-white border border-slate-200 rounded-xl p-6 shadow-card text-center space-y-3">
              <div className="w-11 h-11 rounded-full bg-amber-50 border border-amber-200 flex items-center justify-center mx-auto">
                <ShieldAlert className="w-5 h-5 text-amber-700" />
              </div>
              <h2 className="text-base font-semibold text-slate-900">
                Akses Terbatas untuk {user ? ROLE_LABEL[user.role] : "Akun Ini"}
              </h2>
              <p className="text-xs text-slate-500 leading-relaxed">
                Halaman ini tidak termasuk dalam kewenangan peran Anda saat ini. Silakan kembali ke menu utama
                atau pilih akun institusi yang sesuai di bilah samping.
              </p>
              <div className="pt-2 flex justify-center gap-2">
                <Link
                  href={user ? DEFAULT_ROUTE_BY_ROLE[user.role] : "/"}
                  className="bg-navy text-white text-xs font-semibold px-4 py-2 rounded-lg hover:bg-navy-light transition"
                >
                  Ke Halaman Utama Saya
                </Link>
                <Link
                  href="/"
                  className="bg-white border border-slate-200 text-slate-700 text-xs font-semibold px-4 py-2 rounded-lg hover:bg-slate-50 transition"
                >
                  Ringkasan
                </Link>
              </div>
            </div>
          )}
        </main>

        {/* Subtle Footer */}
        <footer className="no-print border-t border-slate-200/70 py-4 px-6 text-xs text-slate-400 flex flex-wrap items-center justify-between gap-2 max-w-6xl w-full mx-auto">
          <span>© 2026 Konsorsium MaritimTerampil — Surabaya, Gresik &amp; Batam</span>
          <span>Standar SKKNI · Kepatuhan UU PDP No. 27/2022 · Insentif PP No. 45/2019</span>
        </footer>
      </div>

      {/* Toast */}
      {toast && (
        <div className="no-print fixed bottom-5 right-5 z-50 max-w-sm bg-slate-900 text-white px-4 py-3 rounded-xl shadow-lg border border-slate-700 text-xs leading-relaxed">
          {toast}
        </div>
      )}
    </div>
  );
}
