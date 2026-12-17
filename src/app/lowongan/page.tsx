"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  BadgeCheck,
  Briefcase,
  CheckCircle2,
  Download,
  Plus,
  Printer,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { useApp } from "@/components/AppContext";

interface Vacancy {
  id: number;
  title: string;
  type: string;
  city: string;
  company_name: string;
  company_nib: string;
  company_verified: number;
  require_k3_bki: number;
  shift_window: string;
  quota: number;
  required_competencies: Array<{ id: number; code: string; name: string; is_local_tag: number }>;
  match: {
    score: number;
    breakdown: { skkni: number; local: number; k3: number; city: number };
    matchedCompetencies: string[];
    missingCompetencies: string[];
    hasValidK3: boolean;
    k3GatePassed: boolean;
  } | null;
  my_application: { id: number; status: string; match_score: number } | null;
}

interface ApplicationItem {
  id: number;
  vacancy_title: string;
  vacancy_type: string;
  company_name: string;
  graduate_name: string;
  nim_nisn: string;
  school_name: string;
  match_score: number;
  k3_gate_passed: number;
  status: string;
  internship_hours: number;
  school_validated: number;
}

export default function LowonganPage() {
  const { user, refreshTick, showToast, triggerRefresh } = useApp();
  const [vacancies, setVacancies] = useState<Vacancy[]>([]);
  const [apps, setApps] = useState<ApplicationItem[]>([]);
  const [comps, setComps] = useState<Array<{ id: number; code: string; name: string }>>([]);
  const [safetyError, setSafetyError] = useState<string | null>(null);

  // Create vacancy form (GALANGAN / PELABUHAN)
  const [title, setTitle] = useState("Magang Fitter & Pengelasan Lambung Batch 2");
  const [vType, setVType] = useState("MAGANG");
  const [reqCompId, setReqCompId] = useState(1);
  const [requireK3, setRequireK3] = useState(true);
  const [quota, setQuota] = useState(6);

  const load = useCallback(async () => {
    try {
      const [vRes, aRes] = await Promise.all([
        fetch("/api/vacancies", { cache: "no-store" }),
        fetch("/api/applications", { cache: "no-store" }),
      ]);
      if (vRes.ok) {
        const vd = await vRes.json();
        setVacancies(vd.vacancies || []);
        setComps(vd.competencies || []);
      }
      if (aRes.ok) {
        const ad = await aRes.json();
        setApps(ad.applications || []);
      }
    } catch {}
  }, []);

  useEffect(() => {
    load();
  }, [load, refreshTick]);

  const applyVacancy = async (vacancyId: number) => {
    setSafetyError(null);
    const res = await fetch("/api/applications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ vacancy_id: vacancyId }),
    });
    const d = await res.json();
    if (res.ok) {
      showToast(`Lamaran berhasil dikirim! Skor kecocokan: ${d.match.score}% (Lolos Safety Gate K3/BKI).`);
      triggerRefresh();
    } else if (d.safetyGateBlocked) {
      setSafetyError(d.error);
      showToast("DIBLOKIR SAFETY GATE K3/BKI — Verifikasi sertifikat diperlukan!");
      triggerRefresh();
    } else {
      showToast(d.error || "Gagal melamar.");
    }
  };

  const publishVacancy = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/vacancies", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        type: vType,
        city: user?.city || "Surabaya",
        required_competency_ids: [reqCompId],
        require_k3_bki: requireK3,
        quota,
      }),
    });
    const d = await res.json();
    if (res.ok) {
      showToast("Lowongan terverifikasi NIB berhasil dipublikasikan.");
      setTitle("");
      triggerRefresh();
    } else {
      showToast(d.error || "Gagal mempublikasikan lowongan.");
    }
  };

  const updateApplication = async (id: number, status?: string, internship_hours?: number) => {
    const res = await fetch("/api/applications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status, internship_hours }),
    });
    if (res.ok) {
      showToast("Status lamaran / validasi magang berhasil diperbarui.");
      triggerRefresh();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-navy flex items-center gap-2">
            <Briefcase className="w-5 h-5 text-tealmar" />
            Lowongan Terverifikasi NIB, Rule-Based Matching &amp; Safety Gate K3/BKI
          </h1>
          <p className="text-xs text-slate-500">
            Pencocokan deterministik transparan (SKKNI 50% + Lokal 15% + K3/BKI 20% + Kota 15%) tanpa AI black-box.
          </p>
        </div>

        {/* Super Tax Deduction Export Buttons (FR-10 / US-12) */}
        <div className="flex flex-wrap items-center gap-2 no-print">
          <a
            href="/api/exports/super-tax-deduction?format=csv"
            className="inline-flex items-center gap-1.5 bg-emerald-700 text-white text-xs font-bold px-3.5 py-2 rounded-lg hover:bg-emerald-800 transition"
          >
            <Download className="w-3.5 h-3.5" />
            Ekspor Bukti Magang PP 45/2019 (CSV)
          </a>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 bg-white border border-slate-300 text-slate-700 text-xs font-bold px-3 py-2 rounded-lg hover:bg-slate-100 transition"
          >
            <Printer className="w-3.5 h-3.5" />
            Cetak PDF
          </button>
        </div>
      </div>

      {/* Hard Safety Gate Alert */}
      {safetyError && (
        <div className="bg-rose-50 border-l-4 border-rose-600 rounded-r-xl p-4 flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 text-xs text-rose-950">
            <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <div className="font-bold text-sm">SAFETY GATE K3/BKI MEMBLOKIR LAMARAN (FR-05 / US-05)</div>
              <p>{safetyError}</p>
              <p className="text-rose-800">
                <strong>Cara Demo:</strong> Pindah ke peran <strong>[LSP_BKI] Ir. Dedi Pratama</strong> di bar atas →
                buka menu{" "}
                <Link href="/sertifikasi" className="underline font-bold">
                  Sertifikasi K3/BKI
                </Link>{" "}
                → klik <strong>Verifikasi</strong> pada sertifikat Budi Santoso → kembali ke peran LULUSAN dan lamar ulang!
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Create Vacancy Form for GALANGAN / PELABUHAN */}
      {user && ["GALANGAN", "PELABUHAN", "ADMIN"].includes(user.role) && (
        <section className="no-print bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-3">
          <div className="font-bold text-sm text-navy flex items-center gap-1.5">
            <Plus className="w-4 h-4 text-tealmar" />
            Publikasikan Lowongan / Magang Baru (Wajib NIB Terverifikasi)
          </div>
          <form onSubmit={publishVacancy} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 items-end">
            <div className="lg:col-span-2">
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Judul Posisi</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full border border-slate-300 rounded-lg px-2.5 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Kompetensi Wajib</label>
              <select
                value={reqCompId}
                onChange={(e) => setReqCompId(Number(e.target.value))}
                className="w-full border border-slate-300 rounded-lg px-2.5 py-2 text-xs"
              >
                {comps.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} — {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-3 py-2">
              <select
                value={vType}
                onChange={(e) => setVType(e.target.value)}
                className="border border-slate-300 rounded-lg px-2 py-1.5 text-xs"
              >
                <option value="MAGANG">MAGANG</option>
                <option value="KERJA">KERJA</option>
              </select>
              <label className="flex items-center gap-1 text-xs font-semibold text-navy cursor-pointer">
                <input
                  type="checkbox"
                  checked={requireK3}
                  onChange={(e) => setRequireK3(e.target.checked)}
                />
                Wajib K3/BKI
              </label>
            </div>
            <button
              type="submit"
              className="bg-navy text-white text-xs font-bold px-4 py-2 rounded-lg hover:bg-navy-light transition"
            >
              Publikasikan
            </button>
          </form>
        </section>
      )}

      {/* Vacancies Grid */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {vacancies.map((v) => (
          <div key={v.id} className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex flex-col justify-between gap-3">
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5 mb-1">
                    <span className="text-[10px] font-bold bg-navy text-white px-2 py-0.5 rounded">{v.type}</span>
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded">
                      <BadgeCheck className="w-3 h-3" />
                      Terverifikasi NIB ({v.company_nib})
                    </span>
                    {v.require_k3_bki === 1 && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-amber-100 text-amber-900 px-2 py-0.5 rounded">
                        <ShieldCheck className="w-3 h-3" />
                        Safety Gate K3/BKI
                      </span>
                    )}
                  </div>
                  <h3 className="font-bold text-navy text-sm">{v.title}</h3>
                  <div className="text-xs text-slate-600">
                    {v.company_name} • <strong>{v.city}</strong> • Kuota: {v.quota}
                  </div>
                  <div className="text-[11px] text-slate-400">Jadwal: {v.shift_window}</div>
                </div>
                {v.match && (
                  <div className="text-center bg-sky-50 border border-sky-200 rounded-lg px-3 py-1.5 shrink-0">
                    <div className="text-lg font-extrabold text-navy">{v.match.score}%</div>
                    <div className="text-[10px] text-slate-500 font-semibold">Match Score</div>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-1">
                {v.required_competencies.map((rc) => (
                  <span key={rc.id} className="text-[11px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded">
                    {rc.code} — {rc.name}
                  </span>
                ))}
              </div>

              {/* Transparent Rule-Based Breakdown for LULUSAN */}
              {v.match && (
                <div className="bg-slate-50 rounded-lg p-2.5 text-[11px] space-y-1 border border-slate-200">
                  <div className="font-bold text-navy">Rincian Skor Deterministik (Transparan):</div>
                  <div className="grid grid-cols-4 gap-1 text-center">
                    <div className="bg-white rounded p-1 border">
                      SKKNI: <strong>{v.match.breakdown.skkni}/50</strong>
                    </div>
                    <div className="bg-white rounded p-1 border">
                      Lokal: <strong>{v.match.breakdown.local}/15</strong>
                    </div>
                    <div className="bg-white rounded p-1 border">
                      K3/BKI: <strong>{v.match.breakdown.k3}/20</strong>
                    </div>
                    <div className="bg-white rounded p-1 border">
                      Kota: <strong>{v.match.breakdown.city}/15</strong>
                    </div>
                  </div>
                  {v.match.missingCompetencies.length > 0 && (
                    <div className="text-amber-800">
                      <strong>Skill Gap:</strong> {v.match.missingCompetencies.join(", ")}
                    </div>
                  )}
                  {!v.match.k3GatePassed && (
                    <div className="text-rose-700 font-bold">
                      ⚠ Safety Gate K3/BKI Belum Terpenuhi (Sertifikat K3/BKI aktif &amp; VERIFIED belum tersedia).
                    </div>
                  )}
                </div>
              )}
            </div>

            {user?.role === "LULUSAN" && (
              <div>
                {v.my_application ? (
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-2 rounded-lg w-full justify-center">
                    <CheckCircle2 className="w-4 h-4" />
                    Sudah Melamar — Status: {v.my_application.status}
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => applyVacancy(v.id)}
                    className={`w-full text-xs font-bold px-3 py-2 rounded-lg transition ${
                      v.match && !v.match.k3GatePassed
                        ? "bg-amber-500 text-slate-950 hover:bg-amber-600"
                        : "bg-navy text-white hover:bg-navy-light"
                    }`}
                  >
                    {v.match && !v.match.k3GatePassed
                      ? "Coba Lamar (Uji Blokir Safety Gate K3/BKI)"
                      : "Lamar Posisi Ini"}
                  </button>
                )}
              </div>
            )}
          </div>
        ))}
      </section>

      {/* Applications & Internship Hours Management (Super Tax Deduction Data) */}
      <section className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-navy">
              Manajemen Pelamar, Jam Magang &amp; Rekap Bukti PP No. 45/2019 (US-06, US-12)
            </h2>
            <p className="text-xs text-slate-500">
              Peserta berstatus <code>COMPLETED</code> &amp; tervalidasi otomatis masuk ke file ekspor{" "}
              <strong>Super Tax Deduction (PP 45/2019)</strong>.
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="bg-navy text-white">
                <th className="p-2.5">Peserta &amp; Asal Sekolah</th>
                <th className="p-2.5">Program &amp; Perusahaan</th>
                <th className="p-2.5 text-center">Match</th>
                <th className="p-2.5 text-center">K3 Gate</th>
                <th className="p-2.5 text-center">Jam Magang</th>
                <th className="p-2.5 text-center">Status</th>
                <th className="p-2.5 text-center no-print">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {apps.map((a) => (
                <tr key={a.id} className="border-b border-slate-200 hover:bg-slate-50">
                  <td className="p-2.5">
                    <div className="font-bold text-navy">{a.graduate_name}</div>
                    <div className="text-[11px] text-slate-500">
                      {a.school_name} ({a.nim_nisn})
                    </div>
                  </td>
                  <td className="p-2.5">
                    <div className="font-semibold text-slate-800">{a.vacancy_title}</div>
                    <div className="text-[11px] text-slate-500">{a.company_name}</div>
                  </td>
                  <td className="p-2.5 text-center font-bold text-navy">{a.match_score}%</td>
                  <td className="p-2.5 text-center">
                    <span className="bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded font-bold text-[10px]">
                      {a.k3_gate_passed ? "LOLOS" : "N/A"}
                    </span>
                  </td>
                  <td className="p-2.5 text-center font-semibold">
                    {a.internship_hours} jam
                    {a.school_validated === 1 && (
                      <div className="text-[10px] text-emerald-700 font-bold">✓ Validasi Sekolah</div>
                    )}
                  </td>
                  <td className="p-2.5 text-center">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        a.status === "COMPLETED"
                          ? "bg-emerald-100 text-emerald-800"
                          : a.status === "ACCEPTED"
                          ? "bg-sky-100 text-sky-800"
                          : "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {a.status}
                    </span>
                  </td>
                  <td className="p-2.5 text-center no-print">
                    {user && ["GALANGAN", "PELABUHAN", "ADMIN"].includes(user.role) && a.status !== "COMPLETED" && (
                      <button
                        type="button"
                        onClick={() => updateApplication(a.id, "COMPLETED", a.internship_hours || 480)}
                        className="bg-tealmar text-white px-2.5 py-1 rounded text-[11px] font-bold hover:bg-navy"
                      >
                        Selesaikan (480j)
                      </button>
                    )}
                    {user?.role === "SEKOLAH" && a.school_validated === 0 && (
                      <button
                        type="button"
                        onClick={() => updateApplication(a.id)}
                        className="bg-emerald-600 text-white px-2.5 py-1 rounded text-[11px] font-bold hover:bg-emerald-700"
                      >
                        Validasi Jam
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
