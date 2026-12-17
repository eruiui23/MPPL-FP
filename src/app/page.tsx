"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  Briefcase,
  ClipboardCheck,
  Lock,
  MapPin,
  ShieldCheck,
  Users,
} from "lucide-react";
import { useApp } from "@/components/AppContext";

interface OverviewData {
  mov: {
    counts: {
      totalGrads: number;
      verifiedTracers: number;
      totalTracers: number;
      activeIndustry: number;
      totalIndustry: number;
    };
  };
  citySummary: Array<{ city: string; graduates: number; openVacancies: number; verifiedCerts: number }>;
}

const WORKSPACE_SHORTCUTS = [
  {
    title: "Proyeksi Tenaga Kerja Anonim",
    roleLabel: "Galangan & Pelabuhan",
    desc: "Input kebutuhan SDM kuartalan secara privat. Angka agregat hanya terbuka jika minimal 5 perusahaan mengisi kompetensi yang sama.",
    roleId: 3,
    href: "/demand-pool",
    icon: Lock,
  },
  {
    title: "Pencocokan & Gerbang K3/BKI",
    roleLabel: "Lulusan & Asesor LSP/BKI",
    desc: "Rekomendasi magang dan kerja berbasis kompetensi SKKNI dengan validasi otomatis masa berlaku sertifikat keselamatan.",
    roleId: 1,
    href: "/lowongan",
    icon: ShieldCheck,
  },
  {
    title: "Impor Data Sekolah & Mode Offline",
    roleLabel: "SMK & Kampus Vokasi",
    desc: "Unggah data lulusan lewat CSV tanpa mengubah SIAKAD sekolah, didukung penyimpanan lokal saat koneksi tidak stabil.",
    roleId: 2,
    href: "/kompetensi",
    icon: Users,
  },
  {
    title: "Tracer Study & Rekap PP 45/2019",
    roleLabel: "HRD Mitra & Disnaker",
    desc: "Konfirmasi status kerja alumni dalam satu klik untuk memperbarui indikator serapan serta unduh bukti magang insentif vokasi.",
    roleId: 3,
    href: "/tracer",
    icon: ClipboardCheck,
  },
];

export default function HomePage() {
  const { switchRole, refreshTick } = useApp();
  const router = useRouter();
  const [overview, setOverview] = useState<OverviewData | null>(null);

  useEffect(() => {
    fetch("/api/analytics/dashboard?city=ALL", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setOverview(d))
      .catch(() => {});
  }, [refreshTick]);

  const openWorkspace = async (roleId: number, href: string) => {
    await switchRole(roleId);
    router.push(href);
  };

  const totalOpenVacancies =
    overview?.citySummary.reduce((acc, c) => acc + c.openVacancies, 0) ?? 0;
  const totalVerifiedCerts =
    overview?.citySummary.reduce((acc, c) => acc + c.verifiedCerts, 0) ?? 0;

  return (
    <div className="space-y-8">
      {/* Editorial Harbor Hero */}
      <section className="relative overflow-hidden rounded-2xl bg-navy text-white p-6 sm:p-8 shadow-sm">
        <div className="absolute inset-0 nautical-grid opacity-50 pointer-events-none" />
        <div className="relative flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl space-y-3">
            <div className="inline-flex items-center gap-2 text-[11px] font-medium text-teal-200 bg-white/10 px-3 py-1 rounded-full border border-white/10">
              <MapPin className="w-3.5 h-3.5" />
              Ekosistem Vokasi Maritim · Surabaya, Gresik &amp; Batam
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight leading-snug">
              Menghubungkan Talenta Vokasi, Galangan Kapal, dan Pelabuhan Secara Terstandar
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              Portal terpadu untuk pemetaan kompetensi SKKNI, pencocokan magang bersertifikat K3/BKI,
              proyeksi kebutuhan tenaga kerja teranonimisasi, dan pelacakan serapan lulusan terverifikasi.
            </p>
            <div className="flex flex-wrap gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => openWorkspace(6, "/dashboard")}
                className="inline-flex items-center gap-2 bg-white text-navy px-4 py-2.5 rounded-lg text-xs font-semibold hover:bg-slate-100 transition"
              >
                Lihat Analitik Wilayah
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => openWorkspace(1, "/lowongan")}
                className="inline-flex items-center gap-2 bg-white/10 hover:bg-white/15 border border-white/20 text-white px-4 py-2.5 rounded-lg text-xs font-semibold transition"
              >
                <Briefcase className="w-3.5 h-3.5" />
                Jelajahi Lowongan &amp; Magang
              </button>
            </div>
          </div>

          {/* Live Compact Metrics */}
          <div className="grid grid-cols-2 gap-3 lg:w-72 shrink-0">
            <div className="bg-white/10 border border-white/10 rounded-xl p-3.5">
              <div className="text-[11px] text-slate-300">Talenta Terdata</div>
              <div className="text-2xl font-bold tabular-nums mt-0.5">
                {overview?.mov.counts.totalGrads ?? "—"}
              </div>
              <div className="text-[11px] text-teal-200 mt-0.5">5 SMK &amp; Poltek sampel</div>
            </div>
            <div className="bg-white/10 border border-white/10 rounded-xl p-3.5">
              <div className="text-[11px] text-slate-300">Industri Aktif</div>
              <div className="text-2xl font-bold tabular-nums mt-0.5">
                {overview ? `${overview.mov.counts.activeIndustry}/${overview.mov.counts.totalIndustry}` : "—"}
              </div>
              <div className="text-[11px] text-teal-200 mt-0.5">Galangan &amp; pelabuhan</div>
            </div>
            <div className="bg-white/10 border border-white/10 rounded-xl p-3.5">
              <div className="text-[11px] text-slate-300">Lowongan Aktif</div>
              <div className="text-2xl font-bold tabular-nums mt-0.5">{totalOpenVacancies}</div>
              <div className="text-[11px] text-teal-200 mt-0.5">Terverifikasi NIB</div>
            </div>
            <div className="bg-white/10 border border-white/10 rounded-xl p-3.5">
              <div className="text-[11px] text-slate-300">Sertifikat Valid</div>
              <div className="text-2xl font-bold tabular-nums mt-0.5">{totalVerifiedCerts}</div>
              <div className="text-[11px] text-teal-200 mt-0.5">Disahkan LSP &amp; BKI</div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Workspace Entry Points */}
      <section className="space-y-3.5">
        <div>
          <h2 className="text-base font-semibold text-slate-900 tracking-tight">Layanan Utama Ekosistem</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Pilih alur kerja di bawah ini untuk langsung membuka ruang kerja peran terkait.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {WORKSPACE_SHORTCUTS.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.title}
                type="button"
                onClick={() => openWorkspace(item.roleId, item.href)}
                className="text-left group bg-white rounded-xl border border-slate-200/90 p-5 shadow-card hover:border-navy/40 hover:shadow-md transition flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="w-9 h-9 rounded-lg bg-slate-100 group-hover:bg-navy group-hover:text-white text-navy flex items-center justify-center transition">
                      <Icon className="w-4 h-4" />
                    </div>
                    <span className="text-[11px] font-medium text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded-full">
                      {item.roleLabel}
                    </span>
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900 group-hover:text-navy transition">
                      {item.title}
                    </h3>
                    <p className="text-xs text-slate-500 leading-relaxed mt-1">{item.desc}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1 text-xs font-semibold text-tealmar">
                  Buka ruang kerja
                  <ArrowUpRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition" />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Regional Pilot Snapshot + Governance Pillars */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200/90 p-5 shadow-card space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Sebaran Wilayah Layanan</h2>
              <p className="text-xs text-slate-500">Data aktif di tiga klaster industri maritim.</p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {(overview?.citySummary || []).map((c) => (
              <div key={c.city} className="rounded-lg bg-slate-50 border border-slate-200/70 p-3.5 space-y-2">
                <div className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-tealmar" />
                  {c.city}
                </div>
                <div className="space-y-1 text-xs text-slate-600 tabular-nums">
                  <div className="flex justify-between">
                    <span>Lulusan terdata</span>
                    <strong className="text-slate-900">{c.graduates}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span>Lowongan aktif</span>
                    <strong className="text-slate-900">{c.openVacancies}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span>Sertifikat valid</span>
                    <strong className="text-tealmar">{c.verifiedCerts}</strong>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200/90 p-5 shadow-card space-y-3">
          <h2 className="text-sm font-semibold text-slate-900">Prinsip Perlindungan Mitra</h2>
          <ul className="space-y-2.5 text-xs text-slate-600 leading-relaxed">
            <li className="flex gap-2">
              <span className="text-tealmar font-bold">01</span>
              <span>
                <strong className="text-slate-800">Privasi Industri:</strong> Proyeksi tenaga kerja terisolasi
                per perusahaan dan hanya tampil kolektif bila minimal 5 mitra berkontribusi.
              </span>
            </li>
            <li className="flex gap-2">
              <span className="text-tealmar font-bold">02</span>
              <span>
                <strong className="text-slate-800">Safe Harbor Sekolah:</strong> Analitik digunakan untuk
                dukungan pelatihan &amp; kurikulum, tanpa pemeringkatan negatif antar-lembaga.
              </span>
            </li>
            <li className="flex gap-2">
              <span className="text-tealmar font-bold">03</span>
              <span>
                <strong className="text-slate-800">Kepatuhan K3 &amp; BKI:</strong> Penempatan area berisiko
                hanya terbuka bagi kandidat dengan sertifikasi sah dari LSP/BKI.
              </span>
            </li>
          </ul>
        </div>
      </section>
    </div>
  );
}
