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
      showToast(`Lamaran dikirim dengan skor kecocokan ${d.match.score}%.`);
      triggerRefresh();
    } else if (d.safetyGateBlocked) {
      setSafetyError(d.error);
      showToast("Syarat sertifikat K3/BKI belum terpenuhi untuk posisi ini.");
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
      showToast("Lowongan diterbitkan.");
      setTitle("");
      setShowPublishForm(false);
      triggerRefresh();
    } else {
      showToast(d.error || "Gagal menerbitkan lowongan.");
    }
  };

  const updateApplication = async (id: number, status?: string, internship_hours?: number) => {
    const res = await fetch("/api/applications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status, internship_hours }),
    });
    const d = await res.json();
    if (res.ok) {
      showToast("Status penempatan diperbarui.");
      triggerRefresh();
    } else {
      showToast(d.error || "Gagal memperbarui status.");
    }
  };

  const canActOnApplications = Boolean(
    user && ["GALANGAN", "PELABUHAN", "SEKOLAH"].includes(user.role)
  );

  return (
    <div className="space-y-7 hero-enter">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-rule pb-5">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-ink">Lowongan &amp; penempatan magang</h1>
          <p className="text-[13px] text-ink-muted max-w-[66ch]">
            Posisi dari mitra ber-NIB sah dengan rincian skor kompetensi transparan dan gerbang keselamatan K3/BKI.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 no-print">
          {user && ["GALANGAN", "PELABUHAN"].includes(user.role) && (
            <button
              type="button"
              onClick={() => setShowPublishForm((v) => !v)}
              className="inline-flex items-center gap-1.5 bg-ink text-white text-xs font-medium px-3.5 py-2 rounded-[5px] hover:bg-ink-soft active:translate-y-px transition"
            >
              <Plus className="w-3.5 h-3.5" />
              {showPublishForm ? "Tutup form" : "Buat lowongan"}
            </button>
          )}
          {user && ["GALANGAN", "PELABUHAN", "SEKOLAH", "ADMIN"].includes(user.role) && (
            <>
              <a
                href="/api/exports/super-tax-deduction?format=csv"
                className="inline-flex items-center gap-1.5 bg-hull border border-rule text-ink text-xs font-medium px-3.5 py-2 rounded-[5px] hover:border-ink-muted active:translate-y-px transition"
              >
                <Download className="w-3.5 h-3.5 text-harbor" />
                Unduh rekap PP 45/2019
              </a>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 bg-hull border border-rule text-ink-soft text-xs font-medium px-3 py-2 rounded-[5px] hover:border-ink-muted active:translate-y-px transition"
              >
                <Printer className="w-3.5 h-3.5" />
                Cetak
              </button>
            </>
          )}
        </div>
      </div>

      {/* Safety Gate Block Banner */}
      {safetyError && (
        <div className="bg-signal-tint border border-signal/35 rounded-[6px] p-4 flex items-start gap-3">
          <ShieldAlert className="w-4 h-4 text-signal shrink-0 mt-0.5" />
          <div className="text-xs text-ink space-y-1">
            <div className="font-semibold text-signal">Lamaran ditahan karena syarat K3/BKI belum aktif</div>
            <p className="text-ink-soft leading-relaxed">{safetyError}</p>
            <p className="text-ink-muted">
              Periksa status atau tunggu pengesahan asesor di halaman{" "}
              <Link href="/sertifikasi" className="text-ink underline underline-offset-2 font-medium">
                Sertifikasi K3 &amp; BKI
              </Link>
              .
            </p>
          </div>
        </div>
      )}

      {/* Create Vacancy Form */}
      {showPublishForm && user && ["GALANGAN", "PELABUHAN"].includes(user.role) && (
        <section className="no-print bg-hull border border-rule rounded-[6px] p-5 space-y-4">
          <div className="text-sm font-semibold text-ink">Terbitkan lowongan baru</div>
          <form onSubmit={publishVacancy} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
            <div className="lg:col-span-2">
              <label htmlFor="vac-title" className="block text-xs font-medium text-ink-muted mb-1">
                Judul posisi
              </label>
              <input
                id="vac-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full border border-rule rounded-[5px] px-3 py-2 text-xs bg-hull text-ink"
              />
            </div>
            <div>
              <label htmlFor="vac-comp" className="block text-xs font-medium text-ink-muted mb-1">
                Kompetensi utama
              </label>
              <select
                id="vac-comp"
                value={reqCompId}
                onChange={(e) => setReqCompId(Number(e.target.value))}
                className="w-full border border-rule rounded-[5px] px-2.5 py-2 text-xs bg-hull text-ink"
              >
                {comps.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} - {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-3 py-2">
              <select
                aria-label="Jenis lowongan"
                value={vType}
                onChange={(e) => setVType(e.target.value)}
                className="border border-rule rounded-[5px] px-2.5 py-1.5 text-xs bg-hull text-ink"
              >
                <option value="MAGANG">Magang</option>
                <option value="KERJA">Kerja</option>
              </select>
              <label className="flex items-center gap-1.5 text-xs font-medium text-ink cursor-pointer">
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
              className="bg-ink text-white text-xs font-medium px-4 py-2 rounded-[5px] hover:bg-ink-soft active:translate-y-px transition"
            >
              Terbitkan lowongan
            </button>
          </form>
        </section>
      )}

      {/* Vacancies Ledger (Structured rows with clear left/right hierarchy) */}
      <section className="bg-hull border border-rule rounded-[6px] divide-y divide-rule">
        {vacancies.map((v) => (
          <div key={v.id} className="p-5 hover:bg-paper/50 transition-colors space-y-3.5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                  <span className="font-medium text-ink bg-paper border border-rule px-2 py-0.5 rounded-[4px]">
                    {v.type === "MAGANG" ? "Magang" : "Kerja"}
                  </span>
                  <span className="inline-flex items-center gap-1 font-medium text-harbor bg-harbor-tint px-2 py-0.5 rounded-[4px]">
                    <BadgeCheck className="w-3 h-3" />
                    NIB terverifikasi
                  </span>
                  {v.require_k3_bki === 1 && (
                    <span className="inline-flex items-center gap-1 font-medium text-signal bg-signal-tint px-2 py-0.5 rounded-[4px]">
                      <ShieldCheck className="w-3 h-3" />
                      Wajib K3/BKI
                    </span>
                  )}
                  {v.is_own_company && user && ["GALANGAN", "PELABUHAN"].includes(user.role) && (
                    <span className="font-medium text-ink-soft bg-paper border border-ink/20 px-2 py-0.5 rounded-[4px]">
                      Lowongan Anda
                    </span>
                  )}
                </div>

                <h3 className="text-[15px] font-semibold text-ink leading-snug">{v.title}</h3>
                <div className="text-xs text-ink-muted">
                  {v.company_name}, {v.city} — kuota {v.quota} orang ({v.shift_window})
                </div>
              </div>

              <div className="flex items-center gap-4 shrink-0">
                {v.match && (
                  <div className="text-right tabular-nums">
                    <div className="text-2xl font-semibold text-ink leading-none">{v.match.score}%</div>
                    <div className="text-[11px] text-ink-muted mt-1">Kecocokan</div>
                  </div>
                )}

                {user?.role === "LULUSAN" && (
                  <div>
                    {v.my_application ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-harbor bg-harbor-tint border border-harbor/25 px-3 py-2 rounded-[5px]">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Terkirim ({v.my_application.status.toLowerCase()})
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => applyVacancy(v.id)}
                        className={`text-xs font-medium px-3.5 py-2 rounded-[5px] active:translate-y-px transition ${
                          v.match && !v.match.k3GatePassed
                            ? "bg-signal-tint text-signal border border-signal/35 hover:bg-signal hover:text-white"
                            : "bg-ink text-white hover:bg-ink-soft"
                        }`}
                      >
                        {v.match && !v.match.k3GatePassed ? "Uji syarat K3/BKI" : "Lamar posisi"}
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Required competencies & transparent matching breakdown */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap gap-1.5">
                {v.required_competencies.map((rc) => (
                  <span
                    key={rc.id}
                    className="text-xs bg-paper border border-rule text-ink-soft px-2.5 py-0.5 rounded-[4px]"
                  >
                    <span className="font-mono text-[11px] text-ink-muted mr-1">{rc.code}</span>
                    {rc.name}
                  </span>
                ))}
              </div>

              {v.match && (
                <div className="flex flex-wrap items-center gap-3 text-[11px] text-ink-muted tabular-nums">
                  <span>SKKNI <strong className="text-ink">{v.match.breakdown.skkni}/50</strong></span>
                  <span>Lokal <strong className="text-ink">{v.match.breakdown.local}/15</strong></span>
                  <span>K3/BKI <strong className="text-ink">{v.match.breakdown.k3}/20</strong></span>
                  <span>Lokasi <strong className="text-ink">{v.match.breakdown.city}/15</strong></span>
                </div>
              )}
            </div>

            {v.match && (v.match.missingCompetencies.length > 0 || !v.match.k3GatePassed) && (
              <div className="text-xs text-ink-soft bg-paper border border-rule rounded-[5px] px-3 py-2 flex flex-wrap gap-x-4 gap-y-1">
                {v.match.missingCompetencies.length > 0 && (
                  <span>
                    Kompetensi belum terpenuhi: <strong className="text-ink">{v.match.missingCompetencies.join(", ")}</strong>
                  </span>
                )}
                {!v.match.k3GatePassed && (
                  <span className="text-signal font-medium">
                    Memerlukan sertifikat K3/BKI aktif yang telah disahkan LSP/BKI.
                  </span>
                )}
              </div>
            )}
          </div>
        ))}
      </section>

      {/* Applications & PP 45/2019 Ledger Table */}
      <section className="bg-hull border border-rule rounded-[6px] overflow-hidden">
        <div className="px-5 py-4 border-b border-rule">
          <h2 className="text-sm font-semibold text-ink">
            Riwayat penempatan &amp; jam magang (pendukung PP No. 45/2019)
          </h2>
          <p className="text-xs text-ink-muted mt-0.5">
            Peserta berstatus selesai dan tervalidasi sekolah masuk otomatis ke berkas rekap bukti magang.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="bg-paper border-b border-rule text-[11px] font-medium text-ink-muted">
                <th className="py-3 px-4">Peserta</th>
                <th className="py-3 px-4">Program &amp; perusahaan</th>
                <th className="py-3 px-4 text-center">Skor</th>
                <th className="py-3 px-4 text-center">K3/BKI</th>
                <th className="py-3 px-4 text-center">Jam magang</th>
                <th className="py-3 px-4 text-center">Status</th>
                {canActOnApplications && <th className="py-3 px-4 text-right no-print">Tindakan</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-rule">
              {apps.map((a) => (
                <tr key={a.id} className="hover:bg-paper/60 transition-colors">
                  <td className="py-3.5 px-4">
                    <div className="font-semibold text-ink">{a.graduate_name}</div>
                    <div className="text-[11px] text-ink-muted">
                      {a.school_name} (<span className="font-mono">{a.nim_nisn}</span>)
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="font-medium text-ink">{a.vacancy_title}</div>
                    <div className="text-[11px] text-ink-muted">{a.company_name}</div>
                  </td>
                  <td className="py-3.5 px-4 text-center font-semibold text-ink tabular-nums">
                    {a.match_score}%
                  </td>
                  <td className="py-3.5 px-4 text-center">
                    <span className="text-[11px] font-medium text-harbor bg-harbor-tint px-2 py-0.5 rounded-[4px]">
                      {a.k3_gate_passed ? "Lolos" : "N/A"}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-center tabular-nums">
                    <div className="font-medium text-ink">{a.internship_hours} jam</div>
                    {a.school_validated === 1 && (
                      <div className="text-[10px] text-harbor">Tervalidasi sekolah</div>
                    )}
                  </td>
                  <td className="py-3.5 px-4 text-center">
                    <span
                      className={`px-2 py-0.5 rounded-[4px] text-[11px] font-medium ${
                        a.status === "COMPLETED"
                          ? "bg-harbor-tint text-harbor"
                          : a.status === "ACCEPTED"
                          ? "bg-paper border border-rule text-ink"
                          : "bg-paper text-ink-muted"
                      }`}
                    >
                      {a.status}
                    </span>
                  </td>
                  {canActOnApplications && (
                    <td className="py-3.5 px-4 text-right no-print">
                      {user && ["GALANGAN", "PELABUHAN"].includes(user.role) && a.status !== "COMPLETED" && (
                        <button
                          type="button"
                          onClick={() => updateApplication(a.id, "COMPLETED", a.internship_hours || 480)}
                          className="bg-ink text-white px-3 py-1.5 rounded-[4px] text-[11px] font-medium hover:bg-ink-soft active:translate-y-px transition"
                        >
                          Tandai selesai
                        </button>
                      )}
                      {user?.role === "SEKOLAH" && a.school_validated === 0 && (
                        <button
                          type="button"
                          onClick={() => updateApplication(a.id)}
                          className="bg-harbor text-white px-3 py-1.5 rounded-[4px] text-[11px] font-medium hover:bg-[#0B5557] active:translate-y-px transition"
                        >
                          Validasi jam
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
