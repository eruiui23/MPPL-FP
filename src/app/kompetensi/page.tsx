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
      if (res.ok) {
        const d = await res.json();
        setRestricted(Boolean(d.restricted));
        setMessage(d.message || "");
        setCompetencies(d.competencies || []);
        setGraduates(d.graduates || []);
        if (d.graduates?.length && !selectedGrad) {
          setSelectedGrad(d.graduates[0].id);
        }
      }
    } catch {}
  }, [selectedGrad]);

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
      showToast("Kompetensi berhasil disimpan ke profil lulusan.");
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
          ? "Profil kini terbuka untuk pencarian mitra industri."
          : "Profil disembunyikan dari pencarian publik sesuai preferensi UU PDP."
      );
      triggerRefresh();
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
      showToast(`Impor selesai: ${d.imported} data masuk, ${d.errors?.length || 0} baris perlu perbaikan.`);
      triggerRefresh();
    } else {
      showToast(d.error || "Gagal memproses berkas CSV.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Kompetensi &amp; Data Lulusan</h1>
          <p className="text-xs text-slate-500 mt-1">
            Pemetaan unit kompetensi SKKNI perkapalan, keahlian lokal galangan, dan pengelolaan data lulusan.
          </p>
        </div>

        {user?.role === "SEKOLAH" && (
          <button
            type="button"
            onClick={() => setShowCsvPanel((v) => !v)}
            className="inline-flex items-center gap-1.5 bg-white border border-slate-300 text-slate-800 text-xs font-semibold px-3.5 py-2 rounded-lg hover:bg-slate-50 shadow-card transition"
          >
            <FileSpreadsheet className="w-4 h-4 text-tealmar" />
            {showCsvPanel ? "Tutup Panel Impor CSV" : "Impor Massal CSV"}
          </button>
        )}
      </div>

      {restricted && (
        <div className="bg-white border border-amber-200 rounded-xl p-5 shadow-card flex items-start gap-3 text-xs text-slate-700">
          <Lock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <div className="font-semibold text-slate-900">Akses Data Pribadi Dibatasi</div>
            <p className="mt-0.5 text-slate-500">{message}</p>
          </div>
        </div>
      )}

      {/* Bulk CSV Import Panel (Khusus SEKOLAH) */}
      {showCsvPanel && user?.role === "SEKOLAH" && (
        <section className="bg-white rounded-xl border border-slate-200/90 p-5 shadow-card space-y-3.5">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Unggah Data Lulusan via CSV</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Kolom wajib: <code>nama,nim_nisn,jurusan,tahun_lulus,kota,kode_skkni</code> (pisahkan beberapa kode
              dengan titik koma <code>;</code>). Baris tidak valid akan dilaporkan per nomor baris tanpa membatalkan
              baris yang benar.
            </p>
          </div>

          <textarea
            rows={4}
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            className="w-full font-mono text-xs border border-slate-300 rounded-lg p-3 focus:outline-none focus:ring-2 focus:ring-navy/15 focus:border-navy bg-slate-50/70"
          />

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={importCsv}
              className="inline-flex items-center gap-1.5 bg-navy text-white text-xs font-semibold px-4 py-2 rounded-lg hover:bg-navy-light transition"
            >
              <Upload className="w-3.5 h-3.5" />
              Validasi &amp; Impor Data
            </button>
            <button
              type="button"
              onClick={() => setCsvText(SAMPLE_CSV)}
              className="text-xs text-slate-500 hover:text-slate-800"
            >
              Gunakan contoh templat
            </button>
          </div>

          {csvResult && (
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs space-y-1.5">
              <div className="font-semibold text-emerald-700">
                {csvResult.imported} data lulusan valid berhasil ditambahkan.
              </div>
              {csvResult.errors.length > 0 && (
                <div className="text-rose-700 space-y-1">
                  <div className="font-semibold">{csvResult.errors.length} baris dilewati karena kesalahan format:</div>
                  {csvResult.errors.map((err, i) => (
                    <div key={i} className="pl-3 text-rose-600">
                      Baris {err.row}: {err.reason}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* Add Competency Form (Khusus LULUSAN & SEKOLAH) */}
      {user && ["LULUSAN", "SEKOLAH"].includes(user.role) && graduates.length > 0 && (
        <section className="bg-white rounded-xl border border-slate-200/90 p-4 shadow-card flex flex-wrap items-end gap-3">
          {user.role !== "LULUSAN" && (
            <div className="flex-1 min-w-[180px]">
              <label className="block text-[11px] font-medium text-slate-500 mb-1">Nama Lulusan</label>
              <select
                value={selectedGrad || graduates[0]?.id}
                onChange={(e) => setSelectedGrad(Number(e.target.value))}
                className="w-full border border-slate-300 rounded-lg px-2.5 py-2 text-xs bg-white focus:outline-none focus:border-navy"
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
            <label className="block text-[11px] font-medium text-slate-500 mb-1">
              Unit Kompetensi (SKKNI / Keahlian Lokal)
            </label>
            <select
              value={selectedComp}
              onChange={(e) => setSelectedComp(Number(e.target.value))}
              className="w-full border border-slate-300 rounded-lg px-2.5 py-2 text-xs bg-white focus:outline-none focus:border-navy"
            >
              {competencies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.is_local_tag ? `[Lokal] ${c.name}` : `${c.code} — ${c.name}`}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-500 mb-1">Tingkat</label>
            <select
              value={selectedLevel}
              onChange={(e) => setSelectedLevel(e.target.value)}
              className="border border-slate-300 rounded-lg px-2.5 py-2 text-xs bg-white focus:outline-none focus:border-navy"
            >
              <option value="DASAR">Dasar</option>
              <option value="MENENGAH">Menengah</option>
              <option value="MAHIR">Mahir</option>
            </select>
          </div>
          <button
            type="button"
            onClick={() => addComp(selectedGrad || graduates[0].id)}
            className="inline-flex items-center gap-1.5 bg-navy text-white text-xs font-semibold px-4 py-2 rounded-lg hover:bg-navy-light transition"
          >
            <Plus className="w-3.5 h-3.5" />
            Tambahkan
          </button>
        </section>
      )}

      {/* Graduates Directory */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {graduates.map((g) => (
          <div key={g.id} className="bg-white rounded-xl border border-slate-200/90 p-4 shadow-card space-y-3.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="font-semibold text-slate-900 text-sm">{g.full_name}</div>
                <div className="text-xs text-slate-500 mt-0.5">
                  {g.school_name} · {g.major} ({g.graduation_year})
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
                  {g.city} · NIM/NISN {g.nim_nisn}
                  {g.tracer_token ? ` · Kode Tracer ${g.tracer_token}` : ""}
                </div>
              </div>
              {user?.role === "LULUSAN" ? (
                <button
                  type="button"
                  onClick={() => toggleConsent(g)}
                  className={`text-[11px] font-medium px-2.5 py-1 rounded-full border transition shrink-0 ${
                    g.consent_visible
                      ? "bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100"
                      : "bg-slate-100 text-slate-600 border-slate-300 hover:bg-slate-200"
                  }`}
                  title="Preferensi keterbukaan profil sesuai UU PDP No. 27/2022"
                >
                  {g.consent_visible ? "Terbuka ke HRD" : "Profil Privat"}
                </button>
              ) : user && ["SEKOLAH", "ADMIN"].includes(user.role) ? (
                <span
                  className={`text-[11px] font-medium px-2.5 py-1 rounded-full border shrink-0 ${
                    g.consent_visible
                      ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                      : "bg-slate-100 text-slate-600 border-slate-300"
                  }`}
                  title="Status preferensi UU PDP (hanya dapat diubah oleh Lulusan pemilik profil)"
                >
                  {g.consent_visible ? "Terbuka ke HRD" : "Profil Privat"}
                </span>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <div className="text-[11px] font-medium text-slate-400">Kompetensi Terdaftar</div>
              <div className="flex flex-wrap gap-1.5">
                {g.competencies.map((c) => (
                  <span
                    key={c.competency_id}
                    className={`text-[11px] px-2.5 py-1 rounded-md border ${
                      c.is_local_tag
                        ? "bg-amber-50/70 text-amber-900 border-amber-200/80"
                        : "bg-slate-50 text-slate-700 border-slate-200"
                    }`}
                  >
                    <span className="font-mono text-[10px] text-slate-500 mr-1">{c.code}</span>
                    {c.name} <span className="text-slate-400">({c.proficiency_level})</span>
                  </span>
                ))}
              </div>
            </div>

            <div className="pt-2.5 border-t border-slate-100 flex flex-wrap items-center gap-1.5">
              {g.certifications.length === 0 ? (
                <span className="text-xs text-slate-400">Belum ada catatan sertifikasi</span>
              ) : (
                g.certifications.map((cert) => (
                  <span
                    key={cert.id}
                    className={`inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-md ${
                      cert.status === "VERIFIED"
                        ? "bg-emerald-50 text-emerald-800"
                        : cert.status === "PENDING"
                        ? "bg-amber-50 text-amber-800"
                        : "bg-rose-50 text-rose-700"
                    }`}
                  >
                    <ShieldCheck className="w-3 h-3" />
                    {cert.cert_type} · {cert.status}
                  </span>
                ))
              )}
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
