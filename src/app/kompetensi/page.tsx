"use client";

import { useEffect, useState, useCallback } from "react";
import { FileSpreadsheet, Lock, Plus, ShieldCheck, Upload } from "lucide-react";
import { useApp } from "@/components/AppContext";

interface CompStandard {
  id: number;
  code: string;
  name: string;
  category: string;
  is_local_tag: number;
}

interface Graduate {
  id: number;
  full_name: string;
  nim_nisn: string;
  school_name: string;
  major: string;
  graduation_year: number;
  city: string;
  consent_visible: number;
  tracer_token?: string;
  competencies: Array<{ competency_id: number; code: string; name: string; is_local_tag: number; proficiency_level: string }>;
  certifications: Array<{ id: number; cert_type: string; cert_number: string; valid_until: string; status: string }>;
}

const SAMPLE_CSV = `nama,nim_nisn,jurusan,tahun_lulus,kota,kode_skkni
Ahmad Fauzan,00539001,Teknik Pengelasan Kapal,2026,Surabaya,C.301110.012;LOKAL-GAL-01
Dewi Sartika,00539002,Teknik Konstruksi Baja,2026,Gresik,C.301120.004
Raka Pratama,00539003,Teknik Kapal,2026,Surabaya,KODE-TIDAK-TERDAFTAR`;

export default function KompetensiPage() {
  const { user, refreshTick, showToast, triggerRefresh } = useApp();
  const [restricted, setRestricted] = useState(false);
  const [message, setMessage] = useState("");
  const [competencies, setCompetencies] = useState<CompStandard[]>([]);
  const [graduates, setGraduates] = useState<Graduate[]>([]);
  const [selectedGrad, setSelectedGrad] = useState<number>(0);
  const [selectedComp, setSelectedComp] = useState<number>(1);
  const [selectedLevel, setSelectedLevel] = useState("MAHIR");
  const [showCsvPanel, setShowCsvPanel] = useState(false);

  const [csvText, setCsvText] = useState(SAMPLE_CSV);
  const [csvResult, setCsvResult] = useState<{ imported: number; errors: Array<{ row: number; reason: string }> } | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/graduates", { cache: "no-store" });
      if (res.status === 403) {
        const d = await res.json();
        setRestricted(true);
        setMessage(d.error || "Akses data pribadi dibatasi.");
        setGraduates([]);
        return;
      }
      if (res.ok) {
        const d = await res.json();
        setRestricted(Boolean(d.restricted));
        setMessage(d.message || "");
        setCompetencies(d.competencies || []);
        setGraduates(d.graduates || []);
        if (d.graduates?.length) {
          setSelectedGrad((prev) =>
            d.graduates.some((g: Graduate) => g.id === prev) ? prev : d.graduates[0].id
          );
        }
      }
    } catch {}
  }, []);

  useEffect(() => {
    load();
  }, [load, refreshTick]);

  const addComp = async (gradId: number) => {
    const res = await fetch("/api/graduates", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "add_competency",
        graduate_id: gradId,
        competency_id: selectedComp,
        proficiency_level: selectedLevel,
      }),
    });
    if (res.ok) {
      showToast("Kompetensi ditambahkan ke profil lulusan.");
      triggerRefresh();
    } else {
      const e = await res.json();
      showToast(e.error || "Gagal menyimpan kompetensi.");
    }
  };

  const toggleConsent = async (g: Graduate) => {
    const res = await fetch("/api/graduates", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "toggle_consent",
        graduate_id: g.id,
        consent_visible: !g.consent_visible,
      }),
    });
    if (res.ok) {
      showToast(
        !g.consent_visible
          ? "Profil dibuka untuk pencarian mitra industri."
          : "Profil disembunyikan sesuai preferensi UU PDP."
      );
      triggerRefresh();
    } else {
      const e = await res.json();
      showToast(e.error || "Gagal memperbarui preferensi privasi.");
    }
  };

  const importCsv = async () => {
    const res = await fetch("/api/graduates", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "import_csv", csvText }),
    });
    const d = await res.json();
    if (res.ok) {
      setCsvResult({ imported: d.imported, errors: d.errors || [] });
      showToast(`Impor selesai: ${d.imported} data masuk, ${d.errors?.length || 0} baris ditolak.`);
      triggerRefresh();
    } else {
      showToast(d.error || "Gagal memproses berkas CSV.");
    }
  };

  return (
    <div className="space-y-7 hero-enter">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-rule pb-5">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-ink">Kompetensi lulusan</h1>
          <p className="text-[13px] text-ink-muted max-w-[66ch]">
            Pemetaan unit kompetensi standar SKKNI perkapalan, keahlian lokal galangan, dan pengelolaan profil lulusan.
          </p>
        </div>

        {user?.role === "SEKOLAH" && (
          <button
            type="button"
            onClick={() => setShowCsvPanel((v) => !v)}
            className="inline-flex items-center gap-2 bg-hull border border-rule text-ink text-xs font-medium px-3.5 py-2 rounded-[5px] hover:border-ink-muted active:translate-y-px transition"
          >
            <FileSpreadsheet className="w-4 h-4 text-harbor" />
            {showCsvPanel ? "Tutup impor CSV" : "Impor massal CSV"}
          </button>
        )}
      </div>

      {restricted && (
        <div className="bg-hull border border-signal/40 rounded-[6px] p-5 flex items-start gap-3 text-xs">
          <Lock className="w-4 h-4 text-signal shrink-0 mt-0.5" />
          <div>
            <div className="font-semibold text-ink">Akses data pribadi dibatasi</div>
            <p className="mt-1 text-ink-muted">{message}</p>
          </div>
        </div>
      )}

      {/* CSV Import Drawer (SEKOLAH only) */}
      {showCsvPanel && user?.role === "SEKOLAH" && (
        <section className="bg-hull border border-rule rounded-[6px] p-5 space-y-4">
          <div>
            <h2 className="text-sm font-semibold text-ink">Unggah data lulusan lewat CSV</h2>
            <p className="text-xs text-ink-muted mt-1">
              Urutan kolom: <code className="font-mono text-ink">nama,nim_nisn,jurusan,tahun_lulus,kota,kode_skkni</code> (pisahkan beberapa kode kompetensi dengan <code className="font-mono">;</code>). Baris bermasalah akan dilaporkan tanpa menggagalkan baris valid.
            </p>
          </div>

          <textarea
            rows={4}
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            className="w-full font-mono text-xs border border-rule rounded-[5px] p-3 bg-paper text-ink"
          />

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={importCsv}
              className="inline-flex items-center gap-1.5 bg-ink text-white text-xs font-medium px-4 py-2 rounded-[5px] hover:bg-ink-soft active:translate-y-px transition"
            >
              <Upload className="w-3.5 h-3.5" />
              Validasi dan impor
            </button>
            <button
              type="button"
              onClick={() => setCsvText(SAMPLE_CSV)}
              className="text-xs text-ink-muted hover:text-ink underline underline-offset-2"
            >
              Muat contoh templat
            </button>
          </div>

          {csvResult && (
            <div className="border-t border-rule pt-3 text-xs space-y-1.5">
              <div className="font-medium text-harbor">
                {csvResult.imported} lulusan valid berhasil masuk ke basis data.
              </div>
              {csvResult.errors.length > 0 && (
                <div className="text-signal space-y-1">
                  <div className="font-medium">{csvResult.errors.length} baris dilewati:</div>
                  {csvResult.errors.map((err, i) => (
                    <div key={i} className="pl-3">
                      Baris {err.row}: {err.reason}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* Add Competency Bar (LULUSAN & SEKOLAH only) */}
      {user && ["LULUSAN", "SEKOLAH"].includes(user.role) && graduates.length > 0 && (
        <section className="bg-hull border border-rule rounded-[6px] p-4 flex flex-wrap items-end gap-3">
          {user.role !== "LULUSAN" && (
            <div className="flex-1 min-w-[180px]">
              <label htmlFor="select-grad" className="block text-xs font-medium text-ink-muted mb-1">
                Lulusan
              </label>
              <select
                id="select-grad"
                value={selectedGrad || graduates[0]?.id}
                onChange={(e) => setSelectedGrad(Number(e.target.value))}
                className="w-full border border-rule rounded-[5px] px-2.5 py-2 text-xs bg-hull text-ink"
              >
                {graduates.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.full_name} ({g.nim_nisn})
                  </option>
                ))}
              </select>
            </div>
          )}
          <div className="flex-1 min-w-[230px]">
            <label htmlFor="select-comp" className="block text-xs font-medium text-ink-muted mb-1">
              Unit kompetensi (SKKNI atau keahlian lokal)
            </label>
            <select
              id="select-comp"
              value={selectedComp}
              onChange={(e) => setSelectedComp(Number(e.target.value))}
              className="w-full border border-rule rounded-[5px] px-2.5 py-2 text-xs bg-hull text-ink"
            >
              {competencies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.is_local_tag ? `[Lokal] ${c.name}` : `${c.code} - ${c.name}`}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="select-level" className="block text-xs font-medium text-ink-muted mb-1">
              Tingkat
            </label>
            <select
              id="select-level"
              value={selectedLevel}
              onChange={(e) => setSelectedLevel(e.target.value)}
              className="border border-rule rounded-[5px] px-2.5 py-2 text-xs bg-hull text-ink"
            >
              <option value="DASAR">Dasar</option>
              <option value="MENENGAH">Menengah</option>
              <option value="MAHIR">Mahir</option>
            </select>
          </div>
          <button
            type="button"
            onClick={() => addComp(user.role === "LULUSAN" ? graduates[0].id : selectedGrad || graduates[0].id)}
            className="inline-flex items-center gap-1.5 bg-ink text-white text-xs font-medium px-4 py-2 rounded-[5px] hover:bg-ink-soft active:translate-y-px transition"
          >
            <Plus className="w-3.5 h-3.5" />
            Tambah kompetensi
          </button>
        </section>
      )}

      {/* Structured Ledger Directory (Hairline rows instead of identical floating cards) */}
      {!restricted && (
        <section className="bg-hull border border-rule rounded-[6px] divide-y divide-rule">
          {graduates.map((g) => (
            <div key={g.id} className="p-5 hover:bg-paper/50 transition-colors space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-baseline gap-2">
                    <span className="text-sm font-semibold text-ink">{g.full_name}</span>
                    <span className="font-mono text-xs text-ink-muted">{g.nim_nisn}</span>
                  </div>
                  <div className="text-xs text-ink-muted mt-0.5">
                    {g.school_name}, {g.major} ({g.graduation_year}), {g.city}
                    {g.tracer_token ? ` — kode tracer ${g.tracer_token}` : ""}
                  </div>
                </div>

                {user?.role === "LULUSAN" ? (
                  <button
                    type="button"
                    onClick={() => toggleConsent(g)}
                    className={`text-xs font-medium px-3 py-1 rounded-[4px] border active:translate-y-px transition ${
                      g.consent_visible
                        ? "bg-harbor-tint text-harbor border-harbor/30 hover:bg-harbor hover:text-white"
                        : "bg-paper text-ink-muted border-rule hover:border-ink-muted"
                    }`}
                  >
                    {g.consent_visible ? "Profil terbuka ke HRD" : "Profil privat (UU PDP)"}
                  </button>
                ) : user && ["SEKOLAH", "ADMIN"].includes(user.role) ? (
                  <span
                    className={`text-xs font-medium px-2.5 py-0.5 rounded-[4px] border ${
                      g.consent_visible
                        ? "bg-harbor-tint text-harbor border-harbor/25"
                        : "bg-paper text-ink-muted border-rule"
                    }`}
                  >
                    {g.consent_visible ? "Terbuka ke HRD" : "Privat"}
                  </span>
                ) : null}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {g.competencies.map((c) => (
                  <span
                    key={c.competency_id}
                    className={`text-xs px-2.5 py-1 rounded-[4px] border ${
                      c.is_local_tag
                        ? "bg-signal-tint text-signal border-signal/25"
                        : "bg-paper text-ink-soft border-rule"
                    }`}
                  >
                    <span className="font-mono text-[11px] text-ink-muted mr-1.5">{c.code}</span>
                    {c.name} ({c.proficiency_level.toLowerCase()})
                  </span>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="text-ink-muted">Sertifikasi:</span>
                {g.certifications.length === 0 ? (
                  <span className="text-ink-muted">belum terdaftar</span>
                ) : (
                  g.certifications.map((cert) => (
                    <span
                      key={cert.id}
                      className={`inline-flex items-center gap-1 font-medium px-2 py-0.5 rounded-[4px] ${
                        cert.status === "VERIFIED"
                          ? "bg-harbor-tint text-harbor"
                          : cert.status === "PENDING"
                          ? "bg-signal-tint text-signal"
                          : "bg-paper text-ink-muted line-through"
                      }`}
                    >
                      <ShieldCheck className="w-3 h-3" />
                      {cert.cert_type} ({cert.status.toLowerCase()})
                    </span>
                  ))
                )}
              </div>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
