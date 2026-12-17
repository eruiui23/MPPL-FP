"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BarChart3,
  Briefcase,
  CheckCircle2,
  ClipboardCheck,
  Lock,
  ShieldAlert,
  ShieldCheck,
  WifiOff,
} from "lucide-react";
import { useApp } from "@/components/AppContext";

const DEMO_SCENARIOS = [
  {
    step: "Skenario 1",
    title: "Proteksi Rahasia Order Book (k-Anonymity ≥ 5)",
    desc: "Lihat proyeksi privat PT Galangan Nusantara, lalu pindah ke Disnaker: SMAW 3G (6 perusahaan) tampil agregat anonim, sedangkan Propulsi LNG (3 perusahaan) terkunci privasi.",
    roleId: 3, // GALANGAN
    href: "/demand-pool",
    badge: "US-02 • FR-02",
    icon: Lock,
  },
  {
    step: "Skenario 2",
    title: "Safety Gate K3/BKI & Single Authority LSP/BKI",
    desc: "Login sebagai Budi Santoso (K3 PENDING) → lamar lowongan wajib K3 → DIBLOKIR otomatis → pindah ke LSP/BKI untuk verifikasi → kembali lamar & LOLOS.",
    roleId: 1, // LULUSAN
    href: "/lowongan",
    badge: "US-04 & US-05",
    icon: ShieldAlert,
  },
  {
    step: "Skenario 3",
    title: "PWA Offline-First Sync Queue & Impor CSV Sekolah",
    desc: "Nyalakan toggle 'Mode Offline' di bar atas → isi Tracer Study → masuk Antrean Lokal → matikan Offline & klik Sinkronkan ke SQLite. Uji juga Impor CSV di menu Kompetensi.",
    roleId: 1, // LULUSAN
    href: "/tracer",
    badge: "US-07 & US-08",
    icon: WifiOff,
  },
  {
    step: "Skenario 4",
    title: "Konfirmasi Tracer 1-Klik HRD, MOV & Super Tax Deduction",
    desc: "Login sebagai HRD Galangan → klik Konfirmasi 1-Klik pada klaim alumni → lihat Dashboard MOV naik real-time → unduh rekap bukti magang PP No. 45/2019.",
    roleId: 3, // GALANGAN
    href: "/tracer",
    badge: "US-10 & US-12",
    icon: ClipboardCheck,
  },
];

const ACTOR_VALUES = [
  {
    actor: "Lulusan / Calon Magang",
    effort: "Isi profil & tracer ≤ 3 menit (ringan/offline)",
    value: "Lowongan terverifikasi NIB anti-fiktif, skor pencocokan transparan, proteksi consent UU PDP.",
  },
  {
    actor: "SMK (18) & Kampus Vokasi (8)",
    effort: "Impor massal CSV tanpa mengganti SIAKAD",
    value: "Peta celah kurikulum industri, bukti akreditasi, & perlindungan Safe Harbor (non-punitif).",
  },
  {
    actor: "Galangan Kapal (65 Mitra)",
    effort: "Input kuota kuartalan + konfirmasi tracer 1-klik",
    value: "Order book aman (k-anonymity ≥ 5), screening ≥40% lebih cepat, ekspor bukti PP 45/2019.",
  },
  {
    actor: "Operator Pelabuhan",
    effort: "Tentukan slot magang non-peak",
    value: "Safety Gate K3/BKI otomatis menyaring kandidat patuh keselamatan tanpa ganggu operasi rutin.",
  },
  {
    actor: "LSP/BNSP & BKI",
    effort: "Verifikasi nomor & masa berlaku sertifikat",
    value: "Otoritas verifikasi tunggal terjaga (anti-sertifikat palsu) & peningkatan peserta TUK.",
  },
  {
    actor: "Dinas Tenaga Kerja (Disnaker)",
    effort: "Tanpa rekap Excel manual 91 lembaga",
    value: "Dashboard Supply vs Demand lintas Surabaya–Gresik–Batam & progres 5 indikator MOV terverifikasi.",
  },
];

export default function HomePage() {
  const { switchRole } = useApp();
  const router = useRouter();

  const runShortcut = async (roleId: number, href: string) => {
    await switchRole(roleId);
    router.push(href);
  };

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <section className="bg-gradient-to-r from-navy via-navy-light to-tealmar text-white rounded-2xl p-6 md:p-8 shadow-md">
        <div className="max-w-3xl space-y-3">
          <div className="inline-flex items-center gap-2 bg-white/15 px-3 py-1 rounded-full text-xs font-semibold">
            <ShieldCheck className="w-4 h-4 text-emerald-300" />
            Pilot 3 Kota: Surabaya • Gresik • Batam (18 SMK, 8 Kampus Vokasi, 65 Perusahaan)
          </div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight">
            MaritimTerampil — Ekosistem Tenaga Kerja Industri Maritim
          </h1>
          <p className="text-sm text-slate-100 leading-relaxed">
            Platform web responsif &amp; PWA <em>offline-first</em> berbasis Next.js + SQLite yang menurunkan
            langsung seluruh spesifikasi <strong>Dokumen 1 (12 User Story &amp; System Design)</strong> dan{" "}
            <strong>Dokumen 2 (Rencana Proyek Marchewka Edisi ke-5)</strong>.
          </p>
          <div className="flex flex-wrap gap-2.5 pt-2">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 bg-white text-navy px-4 py-2 rounded-lg text-xs font-bold hover:bg-slate-100 transition"
            >
              <BarChart3 className="w-4 h-4" />
              Buka Dashboard MOV &amp; Supply–Demand
            </Link>
            <Link
              href="/lowongan"
              className="inline-flex items-center gap-2 bg-navy-dark/80 border border-white/30 text-white px-4 py-2 rounded-lg text-xs font-bold hover:bg-navy-dark transition"
            >
              <Briefcase className="w-4 h-4" />
              Uji Matching &amp; Safety Gate K3/BKI
            </Link>
          </div>
        </div>
      </section>

      {/* 4 Interactive Demo Shortcuts */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-navy">Skenario Demo Interaktif (1-Klik Pindah Peran)</h2>
            <p className="text-xs text-slate-500">
              Gunakan pintasan di bawah untuk mendemonstrasikan alur bisnis inti secara cepat di depan penguji.
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {DEMO_SCENARIOS.map((sc) => {
            const Icon = sc.icon;
            return (
              <div
                key={sc.step}
                className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm hover:border-tealmar transition flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-tealmar">
                      <Icon className="w-4 h-4" />
                      {sc.step}
                    </span>
                    <span className="text-[11px] font-mono bg-slate-100 text-slate-700 px-2 py-0.5 rounded">
                      {sc.badge}
                    </span>
                  </div>
                  <h3 className="font-bold text-navy text-sm">{sc.title}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{sc.desc}</p>
                </div>
                <button
                  type="button"
                  onClick={() => runShortcut(sc.roleId, sc.href)}
                  className="inline-flex items-center justify-center gap-1.5 bg-navy text-white text-xs font-semibold px-3 py-2 rounded-lg hover:bg-navy-light transition w-full"
                >
                  Jalankan {sc.step}
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Aspek Bisnis: Manfaat > Effort */}
      <section className="space-y-3">
        <div>
          <h2 className="text-lg font-bold text-navy">Aspek Bisnis: Bukti Manfaat &gt; Effort bagi 6 Aktor</h2>
          <p className="text-xs text-slate-500">
            Setiap aktor memiliki insentif nyata sekaligus perlindungan kepentingan yang ditegakkan oleh kode aplikasi.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {ACTOR_VALUES.map((a) => (
            <div key={a.actor} className="bg-white rounded-xl border border-slate-200 p-4 space-y-2 shadow-sm">
              <div className="flex items-center gap-2 font-bold text-sm text-navy">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                {a.actor}
              </div>
              <div className="text-xs">
                <span className="font-semibold text-slate-500">Effort:</span>{" "}
                <span className="text-slate-700">{a.effort}</span>
              </div>
              <div className="text-xs bg-tealmar-light/60 border border-tealmar/20 rounded-lg p-2.5 text-slate-800">
                <span className="font-semibold text-tealmar">Manfaat:</span> {a.value}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
