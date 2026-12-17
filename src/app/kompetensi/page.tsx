"use client";

import { useEffect, useState, useCallback } from "react";
import { FileSpreadsheet, GraduationCap, Lock, Plus, ShieldCheck, Upload } from "lucide-react";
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
  tracer_token: string;
  competencies: Array<{ competency_id: number; code: string; name: string; is_local_tag: number; proficiency_level: string }>;
  certifications: Array<{ id: number; cert_type: string; cert_number: string; valid_until: string; status: string }>;
}

const SAMPLE_CSV = `nama,nim_nisn,jurusan,tahun_lulus,kota,kode_skkni
Ahmad Fauzan,00539001,Teknik Pengelasan Kapal,2026,Surabaya,C.301110.012;LOKAL-GAL-01
Dewi Sartika,00539002,Teknik Konstruksi Baja,2026,Gresik,C.301120.004
Contoh Baris Error,00539003,Teknik Kapal,2026,Surabaya,KODE-SALAH-999`;

export default function KompetensiPage() {
  const { user, refreshTick, showToast, triggerRefresh } = useApp();
  const [restricted, setRestricted] = useState(false);
  const [message, setMessage] = useState("");
  const [competencies, setCompetencies] = useState<CompStandard[]>([]);
  const [graduates, setGraduates] = useState<Graduate[]>([]);
  const [selectedGrad, setSelectedGrad] = useState<number>(0);
  const [selectedComp, setSelectedComp] = useState<number>(1);
  const [selectedLevel, setSelectedLevel] = useState("MAHIR");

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
      showToast("Kompetensi SKKNI/Tag Lokal berhasil ditambahkan.");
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
          ? "Persetujuan UU PDP AKTIF: Profil dapat dilihat HRD mitra."
          : "Persetujuan UU PDP NONAKTIF: Profil disembunyikan dari pencarian HRD."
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
      showToast(`Impor CSV selesai: ${d.imported} berhasil, ${d.errors?.length || 0} baris ditolak.`);
      triggerRefresh();
    } else {
      showToast(d.error || "Gagal impor CSV.");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-navy flex items-center gap-2">
          <GraduationCap className="w-5 h-5 text-tealmar" />
          Profil Kompetensi Hibrida (SKKNI + Tag Lokal) &amp; Impor CSV (FR-01, FR-06)
        </h1>
        <p className="text-xs text-slate-500">
          Standarisasi kompetensi lulusan lintas Surabaya–Gresik–Batam dengan persetujuan privasi UU PDP &amp; impor
          massal tanpa mengganti SIAKAD sekolah.
        </p>
      </div>

      {restricted && (
        <div className="bg-amber-50 border-l-4 border-amber-500 p-4 rounded-r-xl flex items-start gap-3 text-xs text-amber-950">
          <Lock className="w-5 h-5 text-amber-600 shrink-0" />
          <div>
            <div className="font-bold">Proteksi Privasi UU PDP Aktif</div>
            <p>{message}</p>
          </div>
        </div>
      )}

      {/* Bulk CSV Import Panel (SEKOLAH / ADMIN) */}
      {user && ["SEKOLAH", "ADMIN"].includes(user.role) && (
        <section className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-navy flex items-center gap-1.5">
                <FileSpreadsheet className="w-4 h-4 text-tealmar" />
                Impor Massal Data Lulusan via CSV (US-08 — Zero-Disruption SIAKAD)
              </h2>
              <p className="text-xs text-slate-500">
                Format: <code>nama,nim_nisn,jurusan,tahun_lulus,kota,kode_skkni</code> (pisahkan beberapa kode dengan{" "}
                <code>;</code>). Baris contoh ke-3 sengaja berisi kode invalid untuk menguji validasi per baris.
              </p>
            </div>
          </div>

          <textarea
            rows={4}
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            className="w-full font-mono text-xs border border-slate-300 rounded-lg p-3 focus:outline-none focus:border-tealmar bg-slate-50"
          />

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={importCsv}
              className="inline-flex items-center gap-1.5 bg-tealmar text-white text-xs font-bold px-4 py-2 rounded-lg hover:bg-navy transition"
            >
              <Upload className="w-3.5 h-3.5" />
              Validasi &amp; Impor CSV ke SQLite
            </button>
            <button
              type="button"
              onClick={() => setCsvText(SAMPLE_CSV)}
              className="text-xs text-slate-500 hover:text-navy underline"
            >
              Muat Ulang Contoh CSV
            </button>
          </div>

          {csvResult && (
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs space-y-1.5">
              <div className="font-bold text-emerald-700">
                ✓ {csvResult.imported} baris lulusan valid berhasil masuk ke database SQLite.
              </div>
              {csvResult.errors.length > 0 && (
                <div className="text-rose-700 space-y-1">
                  <div className="font-bold">✗ {csvResult.errors.length} baris ditolak tanpa menggagalkan data valid:</div>
                  {csvResult.errors.map((err, i) => (
                    <div key={i} className="pl-3">
                      • Baris #{err.row}: {err.reason}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* Add Competency Bar (LULUSAN / SEKOLAH / ADMIN) */}
      {user && ["LULUSAN", "SEKOLAH", "ADMIN"].includes(user.role) && graduates.length > 0 && (
        <section className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex flex-wrap items-end gap-3">
          <div className="flex-1 min-w-[180px]">
            <label className="block text-[11px] font-bold text-slate-600 mb-1">Pilih Lulusan</label>
            <select
              value={selectedGrad || graduates[0]?.id}
              onChange={(e) => setSelectedGrad(Number(e.target.value))}
              className="w-full border border-slate-300 rounded-lg px-2.5 py-2 text-xs"
            >
              {graduates.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.full_name} ({g.nim_nisn})
                </option>
              ))}
            </select>
          </div>
          <div className="flex-1 min-w-[230px]">
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              Standar Kompetensi (SKKNI / Tag Lokal)
            </label>
            <select
              value={selectedComp}
              onChange={(e) => setSelectedComp(Number(e.target.value))}
              className="w-full border border-slate-300 rounded-lg px-2.5 py-2 text-xs"
            >
              {competencies.map((c) => (
                <option key={c.id} value={c.id}>
                  [{c.is_local_tag ? "TAG LOKAL" : c.code}] {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">Tingkat</label>
            <select
              value={selectedLevel}
              onChange={(e) => setSelectedLevel(e.target.value)}
              className="border border-slate-300 rounded-lg px-2.5 py-2 text-xs"
            >
              <option value="DASAR">DASAR</option>
              <option value="MENENGAH">MENENGAH</option>
              <option value="MAHIR">MAHIR</option>
            </select>
          </div>
          <button
            type="button"
            onClick={() => addComp(selectedGrad || graduates[0].id)}
            className="inline-flex items-center gap-1.5 bg-navy text-white text-xs font-bold px-4 py-2 rounded-lg hover:bg-navy-light transition"
          >
            <Plus className="w-3.5 h-3.5" />
            Tambah Kompetensi
          </button>
        </section>
      )}

      {/* Graduates List */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {graduates.map((g) => (
          <div key={g.id} className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="font-bold text-navy text-sm">{g.full_name}</div>
                <div className="text-xs text-slate-500">
                  {g.school_name} • {g.major} ({g.graduation_year}) • {g.city}
                </div>
                <div className="text-[11px] font-mono text-slate-400">
                  NIM/NISN: {g.nim_nisn} • Token Tracer: {g.tracer_token}
                </div>
              </div>
              {user && ["LULUSAN", "SEKOLAH", "ADMIN"].includes(user.role) && (
                <button
                  type="button"
                  onClick={() => toggleConsent(g)}
                  className={`text-[11px] font-bold px-2.5 py-1 rounded-full border transition ${
                    g.consent_visible
                      ? "bg-emerald-50 text-emerald-800 border-emerald-300"
                      : "bg-rose-50 text-rose-800 border-rose-300"
                  }`}
                  title="Atur persetujuan visibilitas profil sesuai UU PDP No. 27/2022"
                >
                  {g.consent_visible ? "UU PDP: Terbuka HRD" : "UU PDP: Privat"}
                </button>
              )}
            </div>

            <div className="space-y-1.5">
              <div className="text-[11px] font-bold text-slate-500 uppercase">Kompetensi Hibrida (SKKNI + Lokal)</div>
              <div className="flex flex-wrap gap-1.5">
                {g.competencies.map((c) => (
                  <span
                    key={c.competency_id}
                    className={`text-[11px] px-2 py-0.5 rounded-md border ${
                      c.is_local_tag
                        ? "bg-amber-50 text-amber-900 border-amber-200"
                        : "bg-sky-50 text-navy border-sky-200"
                    }`}
                  >
                    <strong>{c.code}</strong> — {c.name} ({c.proficiency_level})
                  </span>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <div className="text-[11px] font-bold text-slate-500 uppercase">Status Sertifikasi K3/BKI/BNSP</div>
              <div className="flex flex-wrap gap-1.5">
                {g.certifications.length === 0 ? (
                  <span className="text-xs text-slate-400 italic">Belum ada sertifikat terdaftar</span>
                ) : (
                  g.certifications.map((cert) => (
                    <span
                      key={cert.id}
                      className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded ${
                        cert.status === "VERIFIED"
                          ? "bg-emerald-100 text-emerald-800"
                          : cert.status === "PENDING"
                          ? "bg-amber-100 text-amber-900"
                          : "bg-rose-100 text-rose-800"
                      }`}
                    >
                      <ShieldCheck className="w-3 h-3" />
                      {cert.cert_type} ({cert.status}) • s.d. {cert.valid_until}
                    </span>
                  ))
                )}
              </div>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
