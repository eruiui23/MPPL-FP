"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { useApp, AuthUser } from "@/components/AppContext";

type Role = AuthUser["role"];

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

const WORKSPACES: Array<{
  title: string;
  actor: string;
  summary: string;
  href: string;
  action: string;
  roles: Role[];
}> = [
  {
    title: "Analitik kinerja & kesenjangan kompetensi",
    actor: "Disnaker, sekolah, LSP/BKI & konsorsium",
    summary:
      "Pantau capaian 5 indikator penempatan lulusan dan perbandingan pasokan terhadap kebutuhan industri dengan prinsip Safe Harbor.",
    href: "/dashboard",
    action: "Buka analitik",
    roles: ["SEKOLAH", "LSP_BKI", "DISNAKER", "ADMIN"],
  },
  {
    title: "Proyeksi tenaga kerja anonim",
    actor: "Galangan kapal, pelabuhan, Disnaker & konsorsium",
    summary:
      "Input rencana kebutuhan SDM per triwulan secara privat. Angka agregat baru terbuka jika minimal 5 perusahaan berbeda mengisi kompetensi yang sama.",
    href: "/demand-pool",
    action: "Buka proyeksi",
    roles: ["GALANGAN", "PELABUHAN", "DISNAKER", "ADMIN"],
  },
  {
    title: "Lowongan, pencocokan & gerbang K3/BKI",
    actor: "Lulusan, sekolah, galangan, pelabuhan & konsorsium",
    summary:
      "Rekomendasi posisi magang dan kerja berdasarkan standar SKKNI dengan validasi otomatis sertifikat keselamatan serta ekspor PP 45/2019.",
    href: "/lowongan",
    action: "Buka lowongan",
    roles: ["LULUSAN", "SEKOLAH", "GALANGAN", "PELABUHAN", "ADMIN"],
  },
  {
    title: "Kompetensi lulusan & impor CSV sekolah",
    actor: "Lulusan, sekolah, industri, LSP/BKI & konsorsium",
    summary:
      "Pemetaan standar SKKNI perkapalan, tag lokal galangan, kontrol privasi UU PDP, serta unggah data massal sekolah lewat CSV.",
    href: "/kompetensi",
    action: "Kelola kompetensi",
    roles: ["LULUSAN", "SEKOLAH", "GALANGAN", "PELABUHAN", "LSP_BKI", "ADMIN"],
  },
  {
    title: "Sertifikasi keselamatan K3 & BKI",
    actor: "Lulusan, sekolah & asesor LSP/BKI",
    summary:
      "Pengajuan klaim nomor registrasi sertifikat oleh lulusan serta pengesahan otoritas tunggal oleh asesor LSP dan BKI.",
    href: "/sertifikasi",
    action: "Buka sertifikasi",
    roles: ["LULUSAN", "SEKOLAH", "LSP_BKI"],
  },
  {
    title: "Tracer study & konfirmasi satu klik HRD",
    actor: "Lulusan, sekolah, galangan, pelabuhan & konsorsium",
    summary:
      "Survei singkat 3 sampai 24 bulan dengan antrean offline lokal, konfirmasi satu klik pemberi kerja, dan audit sampel 10% sekolah.",
    href: "/tracer",
    action: "Buka tracer",
    roles: ["LULUSAN", "SEKOLAH", "GALANGAN", "PELABUHAN", "ADMIN"],
  },
  {
    title: "Mitra ekosistem & log aktivitas permanen",
    actor: "Disnaker & Sekretariat konsorsium",
    summary:
      "Pengesahan legalitas NIB/NPSN mitra pencegah lowongan fiktif serta rekaman aktivitas permanen untuk kepatuhan UU PDP.",
    href: "/audit",
    action: "Buka audit",
    roles: ["DISNAKER", "ADMIN"],
  },
];

const PRIMARY_CTA_BY_ROLE: Record<Role, { label: string; href: string }> = {
  LULUSAN: { label: "Jelajahi lowongan magang", href: "/lowongan" },
  SEKOLAH: { label: "Kelola kompetensi & CSV", href: "/kompetensi" },
  GALANGAN: { label: "Buka proyeksi tenaga kerja", href: "/demand-pool" },
  PELABUHAN: { label: "Buka proyeksi tenaga kerja", href: "/demand-pool" },
  LSP_BKI: { label: "Buka antrean sertifikasi", href: "/sertifikasi" },
  DISNAKER: { label: "Buka analitik wilayah", href: "/dashboard" },
  ADMIN: { label: "Buka mitra & log aktivitas", href: "/audit" },
};

const SECONDARY_CTA_BY_ROLE: Record<Role, { label: string; href: string }> = {
  LULUSAN: { label: "Isi tracer study", href: "/tracer" },
  SEKOLAH: { label: "Lihat analitik kesenjangan", href: "/dashboard" },
  GALANGAN: { label: "Kelola lowongan & PP 45/2019", href: "/lowongan" },
  PELABUHAN: { label: "Kelola lowongan & PP 45/2019", href: "/lowongan" },
  LSP_BKI: { label: "Lihat analitik wilayah", href: "/dashboard" },
  DISNAKER: { label: "Lihat proyeksi anonim", href: "/demand-pool" },
  ADMIN: { label: "Lihat analitik wilayah", href: "/dashboard" },
};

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

      <div className="py-5">
        <svg viewBox="0 0 380 148" className="w-full h-auto" role="img" aria-label="Skema koridor Batam, Gresik, dan Surabaya">
          <line x1="16" y1="36" x2="364" y2="36" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
          <line x1="16" y1="108" x2="364" y2="108" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
          <line x1="88" y1="12" x2="88" y2="136" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
          <line x1="258" y1="12" x2="258" y2="136" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />

          <path
            d="M 68 42 C 122 42, 148 94, 202 94 L 314 102"
            fill="none"
            stroke="#0E6B6E"
            strokeWidth="2.5"
            strokeDasharray="5 4"
          />
          <path d="M 202 94 L 314 102" fill="none" stroke="#C84B11" strokeWidth="2.5" />

          <circle cx="68" cy="42" r="10" fill="rgba(14,107,110,0.28)" />
          <circle cx="68" cy="42" r="4.5" fill="#2DD4BF" />
          <text x="68" y="22" textAnchor="middle" fill="#FFFFFF" fontSize="11.5" fontWeight="600">
            Batam
          </text>
          <text x="68" y="66" textAnchor="middle" fill="#CBD5E1" fontSize="9.5">
            {btm.graduates} lulusan, {btm.openVacancies} lowongan
          </text>

          <circle cx="202" cy="94" r="9" fill="rgba(200,75,17,0.28)" />
          <circle cx="202" cy="94" r="4" fill="#FB923C" />
          <text x="202" y="74" textAnchor="middle" fill="#FFFFFF" fontSize="11.5" fontWeight="600">
            Gresik
          </text>
          <text x="196" y="122" textAnchor="middle" fill="#CBD5E1" fontSize="9.5">
            {grs.graduates} lulusan, {grs.openVacancies} lowongan
          </text>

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
  const { user, refreshTick } = useApp();
  const [overview, setOverview] = useState<OverviewData | null>(null);

  useEffect(() => {
    if (!user) return;
    fetch("/api/analytics/dashboard?city=ALL", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setOverview(d))
      .catch(() => {});
  }, [user, refreshTick]);

  const totalOpenVacancies =
    overview?.citySummary.reduce((acc, c) => acc + c.openVacancies, 0) ?? 0;

  const accessibleWorkspaces = user
    ? WORKSPACES.filter((w) => w.roles.includes(user.role))
    : [];
  const primaryCta = user ? PRIMARY_CTA_BY_ROLE[user.role] : { label: "Masuk", href: "/login" };
  const secondaryCta = user ? SECONDARY_CTA_BY_ROLE[user.role] : { label: "Masuk", href: "/login" };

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
              <Link
                href={primaryCta.href}
                className="inline-flex items-center gap-2 bg-ink text-white px-4 py-2.5 rounded-[5px] text-xs font-medium hover:bg-ink-soft active:translate-y-px transition"
              >
                {primaryCta.label}
              </Link>
              <Link
                href={secondaryCta.href}
                className="inline-flex items-center gap-2 bg-hull border border-rule text-ink px-4 py-2.5 rounded-[5px] text-xs font-medium hover:border-ink-muted active:translate-y-px transition"
              >
                {secondaryCta.label}
              </Link>
            </div>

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

      {/* Role-Scoped Operational Index Ledger */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-base font-semibold tracking-tight text-ink">Modul yang tersedia untuk akun Anda</h2>
          <span className="text-xs text-ink-muted">
            Ditampilkan sesuai hak akses peran aktif
          </span>
        </div>

        <div className="bg-hull border border-rule rounded-[6px] divide-y divide-rule">
          {accessibleWorkspaces.map((item) => (
            <Link
              key={item.href}
              href={item.href}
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
            </Link>
          ))}
        </div>
      </section>

      {/* Governance Pillars */}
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
