"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  Briefcase,
  Building2,
  ClipboardCheck,
  Compass,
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
  section: "Ringkasan" | "Operasional" | "Tata kelola";
  icon: React.ComponentType<{ className?: string }>;
  roles: Role[];
}

const NAV_ITEMS: NavItem[] = [
  {
    href: "/",
    label: "Ikhtisar koridor",
    section: "Ringkasan",
    icon: Compass,
    roles: ["LULUSAN", "SEKOLAH", "GALANGAN", "PELABUHAN", "LSP_BKI", "DISNAKER", "ADMIN"],
  },
  {
    href: "/dashboard",
    label: "Analitik kesenjangan",
    section: "Ringkasan",
    icon: BarChart3,
    roles: ["SEKOLAH", "LSP_BKI", "DISNAKER", "ADMIN"],
  },
  {
    href: "/kompetensi",
    label: "Kompetensi lulusan",
    section: "Operasional",
    icon: GraduationCap,
    roles: ["LULUSAN", "SEKOLAH", "GALANGAN", "PELABUHAN", "LSP_BKI", "ADMIN"],
  },
  {
    href: "/demand-pool",
    label: "Proyeksi tenaga kerja",
    section: "Operasional",
    icon: Lock,
    roles: ["GALANGAN", "PELABUHAN", "DISNAKER", "ADMIN"],
  },
  {
    href: "/lowongan",
    label: "Lowongan & magang",
    section: "Operasional",
    icon: Briefcase,
    roles: ["LULUSAN", "SEKOLAH", "GALANGAN", "PELABUHAN", "ADMIN"],
  },
  {
    href: "/sertifikasi",
    label: "Sertifikasi K3 & BKI",
    section: "Operasional",
    icon: ShieldCheck,
    roles: ["LULUSAN", "SEKOLAH", "LSP_BKI"],
  },
  {
    href: "/tracer",
    label: "Tracer study",
    section: "Operasional",
    icon: ClipboardCheck,
    roles: ["LULUSAN", "SEKOLAH", "GALANGAN", "PELABUHAN", "ADMIN"],
  },
  {
    href: "/audit",
    label: "Mitra & log aktivitas",
    section: "Tata kelola",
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
  LULUSAN: "Lulusan vokasi",
  SEKOLAH: "SMK & kampus vokasi",
  GALANGAN: "Galangan kapal",
  PELABUHAN: "Operator pelabuhan",
  LSP_BKI: "Asesor LSP & BKI",
  DISNAKER: "Dinas Tenaga Kerja",
  ADMIN: "Sekretariat konsorsium",
};

const ROLE_ACCENT: Record<Role, string> = {
  LULUSAN: "bg-sky-700",
  SEKOLAH: "bg-harbor",
  GALANGAN: "bg-signal",
  PELABUHAN: "bg-ink",
  LSP_BKI: "bg-emerald-700",
  DISNAKER: "bg-slate-700",
  ADMIN: "bg-amber-700",
};

function PlimsollMark() {
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden="true">
      <rect width="28" height="28" rx="4" fill="#0D1F2D" />
      <circle cx="14" cy="14" r="6.25" stroke="#FFFFFF" strokeWidth="1.75" />
      <line x1="5" y1="14" x2="23" y2="14" stroke="#C84B11" strokeWidth="2" />
    </svg>
  );
}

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

  const sections: Array<"Ringkasan" | "Operasional" | "Tata kelola"> = [
    "Ringkasan",
    "Operasional",
    "Tata kelola",
  ];

  const renderSidebar = () => (
    <div className="flex flex-col h-full bg-hull">
      <div className="px-5 h-14 border-b border-rule flex items-center justify-between">
        <Link
          href="/"
          className="flex items-center gap-2.5"
          onClick={() => setMobileMenuOpen(false)}
        >
          <PlimsollMark />
          <div className="leading-tight">
            <div className="text-[15px] font-semibold tracking-tight text-ink">
              MaritimTerampil
            </div>
            <div className="text-[11px] text-ink-muted">Surabaya, Gresik, Batam</div>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden p-1.5 text-ink-muted hover:text-ink"
          aria-label="Tutup navigasi"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav aria-label="Navigasi utama" className="flex-1 overflow-y-auto px-3 py-5 space-y-6">
        {sections.map((sec) => {
          const items = visibleNav.filter((i) => i.section === sec);
          if (items.length === 0) return null;
          return (
            <div key={sec} className="space-y-1">
              <div className="px-3 pb-1 text-[11px] font-medium text-ink-muted">{sec}</div>
              {items.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`relative flex items-center gap-2.5 px-3 py-2 rounded-[5px] text-[13px] transition-colors ${
                      active
                        ? "bg-[#EDF1F4] text-ink font-semibold"
                        : "text-ink-soft hover:bg-paper hover:text-ink font-normal"
                    }`}
                  >
                    {active && (
                      <span
                        className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r bg-harbor"
                        aria-hidden="true"
                      />
                    )}
                    <Icon className={`w-4 h-4 shrink-0 ${active ? "text-harbor" : "text-ink-muted"}`} />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          );
        })}
      </nav>

      {/* Active Account Footer */}
      <div className="p-4 border-t border-rule bg-paper/70 space-y-3">
        {user && (
          <div className="space-y-0.5">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-ink-muted">
              <span className={`w-2 h-2 rounded-full ${ROLE_ACCENT[user.role]}`} />
              <span>{ROLE_LABEL[user.role]}</span>
            </div>
            <div className="text-[13px] font-semibold text-ink truncate">{user.name}</div>
            <div className="text-[11px] text-ink-muted truncate">
              {user.institution_name} ({user.city})
            </div>
          </div>
        )}

        <div>
          <label htmlFor="role-switcher" className="block text-[11px] font-medium text-ink-muted mb-1">
            Akun aktif
          </label>
          <select
            id="role-switcher"
            value={user?.id || ""}
            onChange={(e) => handleRoleChange(Number(e.target.value))}
            className="w-full bg-hull border border-rule rounded-[5px] px-2.5 py-1.5 text-xs font-medium text-ink hover:border-ink-muted cursor-pointer transition-colors"
          >
            {accounts.map((acc) => (
              <option key={acc.id} value={acc.id}>
                {ROLE_LABEL[acc.role]}: {acc.name.split(" (")[0]}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-paper text-ink">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:bg-ink focus:text-white focus:px-3 focus:py-2 focus:rounded-[5px] focus:text-xs"
      >
        Lompat ke konten utama
      </a>

      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:block w-[248px] shrink-0 border-r border-rule sticky top-0 h-screen">
        {renderSidebar()}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-ink/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] h-full border-r border-rule z-10">
            {renderSidebar()}
          </aside>
        </div>
      )}

      {/* Workspace Column */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="no-print sticky top-0 z-20 bg-paper/95 backdrop-blur border-b border-rule">
          <div className="max-w-[1120px] mx-auto px-5 sm:px-8 h-14 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden p-1.5 -ml-1.5 rounded-[5px] text-ink-soft hover:bg-hull border border-transparent hover:border-rule"
                aria-label="Buka navigasi"
                aria-expanded={mobileMenuOpen}
              >
                <Menu className="w-5 h-5" />
              </button>
              <span className="text-[13px] font-medium text-ink truncate">
                {currentNav?.label || "MaritimTerampil"}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {offlineQueue.length > 0 && (
                <button
                  type="button"
                  onClick={syncOfflineQueue}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[5px] text-xs font-medium bg-harbor text-white hover:bg-[#0B5557] active:translate-y-px transition"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Sinkronkan ({offlineQueue.length})
                </button>
              )}

              <button
                type="button"
                onClick={() => setSimulatedOffline(!simulatedOffline)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[5px] text-xs font-medium border active:translate-y-px transition ${
                  isOffline
                    ? "bg-signal-tint text-signal border-signal/40"
                    : "bg-hull text-ink-soft border-rule hover:border-ink-muted"
                }`}
                title="Ubah status jaringan untuk menguji antrean penyimpanan lokal"
              >
                {isOffline ? (
                  <WifiOff className="w-3.5 h-3.5 text-signal" />
                ) : (
                  <Wifi className="w-3.5 h-3.5 text-harbor" />
                )}
                <span className="hidden sm:inline">{isOffline ? "Offline" : "Terhubung"}</span>
              </button>

              <button
                type="button"
                onClick={resetDemo}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[5px] text-xs font-medium text-ink-muted hover:text-ink hover:bg-hull border border-transparent hover:border-rule active:translate-y-px transition"
                title="Kembalikan data awal"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Reset data</span>
              </button>
            </div>
          </div>
        </header>

        <main id="main-content" className="flex-1 max-w-[1120px] w-full mx-auto px-5 sm:px-8 py-7 sm:py-9">
          {isCurrentRouteAllowed ? (
            children
          ) : (
            <div className="max-w-md mx-auto mt-12 bg-hull border border-rule rounded-[6px] p-6 space-y-3">
              <div className="flex items-center gap-2 text-signal font-semibold text-sm">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>Halaman tidak tersedia untuk peran ini</span>
              </div>
              <p className="text-[13px] text-ink-muted leading-relaxed">
                Akun {user ? ROLE_LABEL[user.role] : "Anda"} tidak memiliki wewenang pada halaman ini.
                Pilih menu yang tersedia di bilah navigasi atau ganti akun aktif.
              </p>
              <div className="pt-2 flex gap-2">
                <Link
                  href={user ? DEFAULT_ROUTE_BY_ROLE[user.role] : "/"}
                  className="bg-ink text-white text-xs font-medium px-4 py-2 rounded-[5px] hover:bg-ink-soft transition"
                >
                  Buka halaman utama saya
                </Link>
                <Link
                  href="/"
                  className="bg-hull border border-rule text-ink text-xs font-medium px-4 py-2 rounded-[5px] hover:bg-paper transition"
                >
                  Ke ikhtisar
                </Link>
              </div>
            </div>
          )}
        </main>

        <footer className="no-print border-t border-rule py-4 px-5 sm:px-8 max-w-[1120px] w-full mx-auto flex flex-wrap items-center justify-between gap-2 text-[11px] text-ink-muted">
          <span>Konsorsium MaritimTerampil — Koridor Surabaya, Gresik, dan Batam</span>
          <span>SKKNI Perkapalan, UU PDP No. 27/2022, dan PP No. 45/2019</span>
        </footer>
      </div>

      {toast && (
        <div
          role="status"
          className="no-print fixed bottom-5 right-5 z-50 max-w-sm bg-ink text-white px-4 py-3 rounded-[6px] border border-ink-soft shadow-lg text-xs leading-relaxed"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
