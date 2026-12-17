"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { useApp } from "@/components/AppContext";

interface CityStat {
  city: string;
  graduates: number;
  openVacancies: number;
  verifiedCerts: number;
}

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
  citySummary: CityStat[];
}

const WORKSPACES = [
  {
    title: "Proyeksi tenaga kerja anonim",
    actor: "Galangan kapal & pelabuhan",
    summary:
      "Input rencana kebutuhan SDM per triwulan secara privat. Angka agregat baru terbuka jika minimal 5 perusahaan berbeda mengisi kompetensi yang sama.",
    roleId: 3,
    href: "/demand-pool",
    action: "Buka ruang proyeksi",
  },
  {
    title: "Pencocokan lowongan & gerbang keselamatan K3/BKI",
    actor: "Lulusan vokasi & asesor LSP/BKI",
    summary:
      "Rekomendasi posisi magang dan kerja berdasarkan standar SKKNI dengan validasi otomatis status serta masa berlaku sertifikat keselamatan.",
    roleId: 1,
    href: "/lowongan",
    action: "Lihat lowongan aktif",
  },
  {
    title: "Standarisasi profil lulusan & impor CSV sekolah",
    actor: "SMK & kampus vokasi",
    summary:
      "Unggah data alumni secara massal menggunakan templat CSV tanpa mengganti SIAKAD, disertai validasi kesalahan per baris.",
    roleId: 2,
    href: "/kompetensi",
    action: "Kelola data lulusan",
  },
  {
    title: "Tracer study, konfirmasi satu klik & bukti PP 45/2019",
    actor: "HRD mitra industri",
    summary:
      "Konfirmasi klaim kerja alumni dalam satu klik untuk memperbarui indikator serapan wilayah serta unduh rekap jam magang insentif vokasi.",
    roleId: 3,
    href: "/tracer",
    action: "Buka konfirmasi tracer",
  },
];

function CorridorSchematic({ cities }: { cities: CityStat[] }) {
  const byCity = (name: string) =>
    cities.find((c) => c.city === name) || { city: name, graduates: 0, openVacancies: 0, verifiedCerts: 0 };

  const btm = byCity("Batam");
  const grs = byCity("Gresik");
  const sby = byCity("Surabaya");

  return (
    <div className="bg-ink text-white rounded-[6px] p-5 border border-ink-soft flex flex-col justify-between h-full">
      <div className="flex items-center justify-between border-b border-white/15 pb-3">
        <span className="text-xs font-medium text-slate-300">Peta operasi tiga koridor pilot</span>
        <span className="font-mono text-[11px] text-teal-300">3 klaster aktif</span>
      </div>

      {/* Geometric Maritime Corridor Route Diagram */}
      <div className="py-5">
        <svg viewBox="0 0 380 148" className="w-full h-auto" role="img" aria-label="Skema koridor Batam, Gresik, dan Surabaya">
          {/* Subtle latitude/longitude chart hairlines */}
          <line x1="16" y1="36" x2="364" y2="36" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
          <line x1="16" y1="108" x2="364" y2="108" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
          <line x1="88" y1="12" x2="88" y2="136" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
          <line x1="258" y1="12" x2="258" y2="136" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />

          {/* Sea corridor connecting path: Batam (NW) -> Gresik -> Surabaya (SE) */}
          <path
            d="M 68 42 C 122 42, 148 94, 202 94 L 314 102"
            fill="none"
            stroke="#0E6B6E"
            strokeWidth="2.5"
            strokeDasharray="5 4"
          />
          <path
            d="M 202 94 L 314 102"
            fill="none"
            stroke="#C84B11"
            strokeWidth="2.5"
          />

          {/* Node 1: Batam */}
          <circle cx="68" cy="42" r="10" fill="rgba(14,107,110,0.28)" />
          <circle cx="68" cy="42" r="4.5" fill="#2DD4BF" />
          <text x="68" y="22" textAnchor="middle" fill="#FFFFFF" fontSize="11.5" fontWeight="600">
            Batam
          </text>
          <text x="68" y="66" textAnchor="middle" fill="#CBD5E1" fontSize="9.5">
            {btm.graduates} lulusan, {btm.openVacancies} lowongan
          </text>

          {/* Node 2: Gresik */}
          <circle cx="202" cy="94" r="9" fill="rgba(200,75,17,0.28)" />
          <circle cx="202" cy="94" r="4" fill="#FB923C" />
          <text x="202" y="74" textAnchor="middle" fill="#FFFFFF" fontSize="11.5" fontWeight="600">
            Gresik
          </text>
          <text x="196" y="122" textAnchor="middle" fill="#CBD5E1" fontSize="9.5">
            {grs.graduates} lulusan, {grs.openVacancies} lowongan
          </text>

          {/* Node 3: Surabaya */}
          <circle cx="314" cy="102" r="11" fill="rgba(200,75,17,0.32)" />
          <circle cx="314" cy="102" r="5" fill="#FFFFFF" stroke="#C84B11" strokeWidth="2" />
          <text x="314" y="80" textAnchor="middle" fill="#FFFFFF" fontSize="11.5" fontWeight="600">
            Surabaya
          </text>
          <text x="314" y="132" textAnchor="middle" fill="#CBD5E1" fontSize="9.5">
            {sby.graduates} lulusan, {sby.openVacancies} lowongan
          </text>
        </svg>
      </div>

      {/* Bottom Telemetry Bar */}
      <div className="grid grid-cols-3 gap-3 border-t border-white/15 pt-3.5 text-xs tabular-nums">
        {cities.map((c) => (
          <div key={c.city}>
            <div className="text-slate-400 text-[11px]">{c.city}</div>
            <div className="font-semibold text-white mt-0.5">{c.verifiedCerts} sert. sah</div>
          </div>
        ))}
      </div>
    </div>
  );
}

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

  return (
    <div className="space-y-10 hero-enter">
      {/* Asymmetric Editorial Opening */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 bg-hull border border-rule rounded-[6px] p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <h1 className="text-[28px] sm:text-[34px] font-semibold tracking-[-0.025em] leading-[1.18] text-ink max-w-[24ch]">
              Sistem penempatan tenaga kerja industri maritim
            </h1>
            <p className="text-sm text-ink-muted leading-relaxed max-w-[60ch]">
              Menyatukan standar kompetensi SKKNI perkapalan, proyeksi tenaga kerja galangan secara
              anonim, verifikasi sertifikat K3/BKI, dan pelacakan serapan alumni di koridor Surabaya,
              Gresik, dan Batam.
            </p>
          </div>

          <div className="space-y-5">
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => openWorkspace(6, "/dashboard")}
                className="inline-flex items-center gap-2 bg-ink text-white px-4 py-2.5 rounded-[5px] text-xs font-medium hover:bg-ink-soft active:translate-y-px transition"
              >
                Buka analitik wilayah
              </button>
              <button
                type="button"
                onClick={() => openWorkspace(1, "/lowongan")}
                className="inline-flex items-center gap-2 bg-hull border border-rule text-ink px-4 py-2.5 rounded-[5px] text-xs font-medium hover:border-ink-muted active:translate-y-px transition"
              >
                Jelajahi lowongan magang
              </button>
            </div>

            {/* Quiet Fact Strip */}
            <div className="grid grid-cols-3 gap-4 pt-4 border-t border-rule tabular-nums">
              <div>
                <div className="text-xl font-semibold text-ink">
                  {overview?.mov.counts.totalGrads ?? "—"}
                </div>
                <div className="text-[11px] text-ink-muted mt-0.5">Lulusan terdata</div>
              </div>
              <div>
                <div className="text-xl font-semibold text-ink">
                  {overview
                    ? `${overview.mov.counts.activeIndustry}/${overview.mov.counts.totalIndustry}`
                    : "—"}
                </div>
                <div className="text-[11px] text-ink-muted mt-0.5">Industri aktif</div>
              </div>
              <div>
                <div className="text-xl font-semibold text-harbor">{totalOpenVacancies}</div>
                <div className="text-[11px] text-ink-muted mt-0.5">Lowongan terverifikasi NIB</div>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5">
          <CorridorSchematic cities={overview?.citySummary || []} />
        </div>
      </section>

      {/* Operational Index Ledger (Hairline-divided rows, not SaaS card grid) */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-base font-semibold tracking-tight text-ink">Alur kerja ekosistem</h2>
          <span className="text-xs text-ink-muted">
            Pilih baris untuk membuka modul beserta peran institusinya
          </span>
        </div>

        <div className="bg-hull border border-rule rounded-[6px] divide-y divide-rule">
          {WORKSPACES.map((item) => (
            <button
              key={item.title}
              type="button"
              onClick={() => openWorkspace(item.roleId, item.href)}
              className="w-full text-left px-5 py-4 hover:bg-paper/80 transition-colors grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-4 items-center group"
            >
              <div className="md:col-span-4">
                <div className="text-sm font-semibold text-ink group-hover:text-harbor transition-colors">
                  {item.title}
                </div>
                <div className="text-xs text-ink-muted mt-0.5">{item.actor}</div>
              </div>
              <div className="md:col-span-6 text-xs text-ink-soft leading-relaxed">{item.summary}</div>
              <div className="md:col-span-2 flex md:justify-end">
                <span className="inline-flex items-center gap-1 text-xs font-medium text-harbor">
                  {item.action}
                  <ArrowUpRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Quiet Governance Pillars (No numbered 01/02/03 slop!) */}
      <section className="bg-hull border border-rule rounded-[6px] grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-rule">
        <div className="p-5 space-y-1.5">
          <h3 className="text-[13px] font-semibold text-ink">Kerahasiaan proyeksi galangan</h3>
          <p className="text-xs text-ink-muted leading-relaxed">
            Rencana tenaga kerja terisolasi pada partisi tiap perusahaan dan hanya ditayangkan sebagai
            agregat anonim bila sedikitnya 5 mitra mengisi kompetensi serupa.
          </p>
        </div>
        <div className="p-5 space-y-1.5">
          <h3 className="text-[13px] font-semibold text-ink">Kebijakan Safe Harbor pendidikan</h3>
          <p className="text-xs text-ink-muted leading-relaxed">
            Analitik kesenjangan diarahkan untuk penyelarasan kurikulum dan subsidi pelatihan tanpa
            pemeringkatan negatif antar-SMK maupun kampus vokasi.
          </p>
        </div>
        <div className="p-5 space-y-1.5">
          <h3 className="text-[13px] font-semibold text-ink">Otoritas tunggal keselamatan K3/BKI</h3>
          <p className="text-xs text-ink-muted leading-relaxed">
            Penempatan pada posisi berisiko tinggi mensyaratkan sertifikat keselamatan aktif yang
            disahkan secara resmi oleh asesor LSP atau BKI.
          </p>
        </div>
      </section>
    </div>
  );
}
