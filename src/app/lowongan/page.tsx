"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  BadgeCheck,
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
  is_own_company?: boolean;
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
  const [showPublishForm, setShowPublishForm] = useState(false);

  const [title, setTitle] = useState("Magang Fitter & Pengelasan Lambung Batch 2");
  const [vType, setVType] = useState("MAGANG");
  const [reqCompId, setReqCompId] = useState(1);
  const [requireK3, setRequireK3] = useState(true);
  const [quota] = useState(6);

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
      showToast(`Lamaran terkirim. Skor kecocokan Anda ${d.match.score}% dan syarat K3/BKI terpenuhi.`);
      triggerRefresh();
    } else if (d.safetyGateBlocked) {
      setSafetyError(d.error);
      showToast("Syarat keselamatan K3/BKI belum terpenuhi untuk posisi ini.");
      triggerRefresh();
    } else {
      showToast(d.error || "Gagal mengirim lamaran.");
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
      showToast("Lowongan baru berhasil dipublikasikan.");
      setTitle("");
      setShowPublishForm(false);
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
      showToast("Perubahan status magang berhasil disimpan.");
      triggerRefresh();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Lowongan &amp; Penempatan Magang</h1>
          <p className="text-xs text-slate-500 mt-1">
            Daftar lowongan dari mitra terverifikasi NIB dengan penilaian kecocokan transparan dan verifikasi keselamatan K3/BKI.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 no-print">
          {user && ["GALANGAN", "PELABUHAN"].includes(user.role) && (
            <button
              type="button"
              onClick={() => setShowPublishForm((v) => !v)}
              className="inline-flex items-center gap-1.5 bg-navy text-white text-xs font-semibold px-3.5 py-2 rounded-lg hover:bg-navy-light transition"
            >
              <Plus className="w-3.5 h-3.5" />
              {showPublishForm ? "Tutup Form" : "Buat Lowongan"}
            </button>
          )}
          {user && ["GALANGAN", "PELABUHAN", "SEKOLAH", "ADMIN"].includes(user.role) && (
            <>
              <a
                href="/api/exports/super-tax-deduction?format=csv"
                className="inline-flex items-center gap-1.5 bg-white border border-slate-300 text-slate-800 text-xs font-semibold px-3.5 py-2 rounded-lg hover:bg-slate-50 shadow-card transition"
              >
                <Download className="w-3.5 h-3.5 text-tealmar" />
                Ekspor Rekap PP 45/2019
              </a>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 bg-white border border-slate-300 text-slate-700 text-xs font-medium px-3 py-2 rounded-lg hover:bg-slate-50 shadow-card transition"
              >
                <Printer className="w-3.5 h-3.5" />
                Cetak
              </button>
            </>
          )}
        </div>
      </div>

      {/* Safety Gate Notice */}
      {safetyError && (
        <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div className="text-xs text-rose-900 space-y-1">
            <div className="font-semibold text-sm">Lamaran Belum Dapat Diproses — Syarat K3/BKI Belum Aktif</div>
            <p className="text-rose-800 leading-relaxed">{safetyError}</p>
            <p className="text-rose-700">
              Periksa status atau ajukan verifikasi sertifikat keselamatan di halaman{" "}
              <Link href="/sertifikasi" className="underline font-semibold">
                Sertifikasi K3 &amp; BKI
              </Link>
              .
            </p>
          </div>
        </div>
      )}

      {/* Create Vacancy Form (Khusus GALANGAN & PELABUHAN) */}
      {showPublishForm && user && ["GALANGAN", "PELABUHAN"].includes(user.role) && (
        <section className="no-print bg-white rounded-xl border border-slate-200/90 p-5 shadow-card space-y-3.5">
          <div className="text-sm font-semibold text-slate-900">Publikasikan Lowongan Baru</div>
          <form onSubmit={publishVacancy} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
            <div className="lg:col-span-2">
              <label className="block text-[11px] font-medium text-slate-500 mb-1">Judul Posisi</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-navy"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1">Kompetensi Utama</label>
              <select
                value={reqCompId}
                onChange={(e) => setReqCompId(Number(e.target.value))}
                className="w-full border border-slate-300 rounded-lg px-2.5 py-2 text-xs bg-white focus:outline-none focus:border-navy"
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
                className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs bg-white"
              >
                <option value="MAGANG">Magang</option>
                <option value="KERJA">Kerja</option>
              </select>
              <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700 cursor-pointer">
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
              className="bg-navy text-white text-xs font-semibold px-4 py-2 rounded-lg hover:bg-navy-light transition"
            >
              Terbitkan
            </button>
          </form>
        </section>
      )}

      {/* Vacancies Grid */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {vacancies.map((v) => (
          <div
            key={v.id}
            className="bg-white rounded-xl border border-slate-200/90 p-5 shadow-card flex flex-col justify-between gap-4 hover:border-slate-300 transition"
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[10px] font-semibold uppercase tracking-wide bg-slate-100 text-slate-700 px-2 py-0.5 rounded">
                      {v.type}
                    </span>
                    {v.is_own_company && user && ["GALANGAN", "PELABUHAN"].includes(user.role) && (
                      <span className="text-[10px] font-semibold bg-navy text-white px-2 py-0.5 rounded">
                        Lowongan Anda
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 text-[10px] font-medium text-tealmar bg-tealmar-light px-2 py-0.5 rounded">
                      <BadgeCheck className="w-3 h-3" />
                      NIB Terverifikasi
                    </span>
                    {v.require_k3_bki === 1 && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-medium text-amber-800 bg-amber-50 border border-amber-200/80 px-2 py-0.5 rounded">
                        <ShieldCheck className="w-3 h-3" />
                        Wajib K3/BKI
                      </span>
                    )}
                  </div>
                  <h3 className="font-semibold text-slate-900 text-sm leading-snug pt-0.5">{v.title}</h3>
                  <div className="text-xs text-slate-500">
                    {v.company_name} · {v.city} · Kuota {v.quota} orang
                  </div>
                  <div className="text-[11px] text-slate-400">{v.shift_window}</div>
                </div>

                {v.match && (
                  <div className="text-right shrink-0">
                    <div className="text-xl font-bold text-navy tabular-nums leading-none">
                      {v.match.score}%
                    </div>
                    <div className="text-[10px] text-slate-400 mt-1">Kecocokan</div>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {v.required_competencies.map((rc) => (
                  <span
                    key={rc.id}
                    className="text-[11px] bg-slate-50 border border-slate-200/80 text-slate-600 px-2 py-0.5 rounded-md"
                  >
                    {rc.name}
                  </span>
                ))}
              </div>

              {v.match && (
                <div className="bg-slate-50/90 rounded-lg p-3 text-[11px] space-y-2 border border-slate-200/70">
                  <div className="grid grid-cols-4 gap-1.5 text-center tabular-nums">
                    <div className="bg-white rounded-md py-1.5 px-1 border border-slate-200/70">
                      <div className="text-[10px] text-slate-400">SKKNI</div>
                      <div className="font-semibold text-slate-800">{v.match.breakdown.skkni}/50</div>
                    </div>
                    <div className="bg-white rounded-md py-1.5 px-1 border border-slate-200/70">
                      <div className="text-[10px] text-slate-400">Lokal</div>
                      <div className="font-semibold text-slate-800">{v.match.breakdown.local}/15</div>
                    </div>
                    <div className="bg-white rounded-md py-1.5 px-1 border border-slate-200/70">
                      <div className="text-[10px] text-slate-400">K3/BKI</div>
                      <div className="font-semibold text-slate-800">{v.match.breakdown.k3}/20</div>
                    </div>
                    <div className="bg-white rounded-md py-1.5 px-1 border border-slate-200/70">
                      <div className="text-[10px] text-slate-400">Lokasi</div>
                      <div className="font-semibold text-slate-800">{v.match.breakdown.city}/15</div>
                    </div>
                  </div>
                  {v.match.missingCompetencies.length > 0 && (
                    <div className="text-slate-600">
                      <span className="font-medium text-amber-800">Perlu dilengkapi:</span>{" "}
                      {v.match.missingCompetencies.join(", ")}
                    </div>
                  )}
                  {!v.match.k3GatePassed && (
                    <div className="text-rose-700 font-medium">
                      Memerlukan sertifikat K3/BKI berstatus terverifikasi dan masih berlaku.
                    </div>
                  )}
                </div>
              )}
            </div>

            {user?.role === "LULUSAN" && (
              <div>
                {v.my_application ? (
                  <div className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-2 rounded-lg w-full">
                    <CheckCircle2 className="w-4 h-4" />
                    Lamaran Terkirim · {v.my_application.status}
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => applyVacancy(v.id)}
                    className={`w-full text-xs font-semibold px-3.5 py-2.5 rounded-lg transition ${
                      v.match && !v.match.k3GatePassed
                        ? "bg-amber-50 text-amber-900 border border-amber-300 hover:bg-amber-100"
                        : "bg-navy text-white hover:bg-navy-light"
                    }`}
                  >
                    {v.match && !v.match.k3GatePassed
                      ? "Ajukan Lamaran (Verifikasi K3 Diperlukan)"
                      : "Lamar Posisi Ini"}
                  </button>
                )}
              </div>
            )}
          </div>
        ))}
      </section>

      {/* Applications & Internship Log */}
      <section className="bg-white rounded-xl border border-slate-200/90 shadow-card overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200/80">
          <h2 className="text-sm font-semibold text-slate-900">
            Riwayat Penempatan &amp; Jam Magang (Pendukung PP No. 45/2019)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Peserta berstatus selesai dan tervalidasi sekolah otomatis masuk dalam berkas rekap bukti magang.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-4">Peserta</th>
                <th className="py-3 px-4">Program &amp; Mitra</th>
                <th className="py-3 px-4 text-center">Skor</th>
                <th className="py-3 px-4 text-center">K3/BKI</th>
                <th className="py-3 px-4 text-center">Jam Magang</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-right no-print">Tindakan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {apps.map((a) => (
                <tr key={a.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4">
                    <div className="font-semibold text-slate-900">{a.graduate_name}</div>
                    <div className="text-[11px] text-slate-500">
                      {a.school_name} · {a.nim_nisn}
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-medium text-slate-800">{a.vacancy_title}</div>
                    <div className="text-[11px] text-slate-500">{a.company_name}</div>
                  </td>
                  <td className="py-3 px-4 text-center font-semibold text-slate-900 tabular-nums">
                    {a.match_score}%
                  </td>
                  <td className="py-3 px-4 text-center">
                    <span className="text-[11px] font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                      {a.k3_gate_passed ? "Lolos" : "—"}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-center tabular-nums">
                    <span className="font-medium text-slate-800">{a.internship_hours} jam</span>
                    {a.school_validated === 1 && (
                      <div className="text-[10px] text-tealmar font-medium">Tervalidasi sekolah</div>
                    )}
                  </td>
                  <td className="py-3 px-4 text-center">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
                        a.status === "COMPLETED"
                          ? "bg-emerald-50 text-emerald-700"
                          : a.status === "ACCEPTED"
                          ? "bg-sky-50 text-sky-700"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {a.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right no-print">
                    {user && ["GALANGAN", "PELABUHAN"].includes(user.role) && a.status !== "COMPLETED" && (
                      <button
                        type="button"
                        onClick={() => updateApplication(a.id, "COMPLETED", a.internship_hours || 480)}
                        className="bg-navy text-white px-2.5 py-1.5 rounded-md text-[11px] font-medium hover:bg-navy-light"
                      >
                        Tandai Selesai
                      </button>
                    )}
                    {user?.role === "SEKOLAH" && a.school_validated === 0 && (
                      <button
                        type="button"
                        onClick={() => updateApplication(a.id)}
                        className="bg-tealmar text-white px-2.5 py-1.5 rounded-md text-[11px] font-medium hover:bg-teal-800"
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
