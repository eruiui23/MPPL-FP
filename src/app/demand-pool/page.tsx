"use client";

import { useEffect, useState, useCallback } from "react";
import { EyeOff, Lock, Plus, ShieldCheck } from "lucide-react";
import { useApp } from "@/components/AppContext";

interface Forecast {
  id: number;
  competency_code: string;
  competency_name: string;
  city: string;
  quarter: string;
  headcount_needed: number;
  notes_private: string;
}

interface PublicAgg {
  competency_id: number;
  code: string;
  name: string;
  company_count: number;
  k_threshold: number;
  privacy_locked: boolean;
  total_demand: number | null;
  supply_graduates: number;
}

export default function DemandPoolPage() {
  const { user, refreshTick, showToast, triggerRefresh } = useApp();
  const [canInput, setCanInput] = useState(false);
  const [privacyNotice, setPrivacyNotice] = useState("");
  const [myForecasts, setMyForecasts] = useState<Forecast[]>([]);
  const [publicAggs, setPublicAggs] = useState<PublicAgg[]>([]);
  const [competencies, setCompetencies] = useState<Array<{ id: number; code: string; name: string }>>([]);

  const [compId, setCompId] = useState(5);
  const [quarter, setQuarter] = useState("2027-Q2");
  const [headcount, setHeadcount] = useState(12);
  const [notes, setNotes] = useState("Kontrak reparasi kapal proyek internal (RAHASIA)");

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/demand-forecasts", { cache: "no-store" });
      if (res.ok) {
        const d = await res.json();
        setCanInput(Boolean(d.canInputPrivate));
        setPrivacyNotice(d.privacyNotice || "");
        setMyForecasts(d.myForecasts || []);
        setPublicAggs(d.publicAggregates || []);
        setCompetencies(d.competencies || []);
      }
    } catch {}
  }, []);

  useEffect(() => {
    load();
  }, [load, refreshTick]);

  const submitForecast = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/demand-forecasts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        competency_id: compId,
        city: user?.city || "Surabaya",
        quarter,
        headcount_needed: headcount,
        notes_private: notes,
      }),
    });
    const d = await res.json();
    if (res.ok) {
      showToast("Proyeksi privat tersimpan di partisi tenant perusahaan Anda (terisolasi dari kompetitor).");
      triggerRefresh();
    } else {
      showToast(d.error || "Gagal menyimpan proyeksi.");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-navy flex items-center gap-2">
          <Lock className="w-5 h-5 text-tealmar" />
          Demand Pool Teranonimisasi — Proteksi Order Book (FR-02 / US-02)
        </h1>
        <p className="text-xs text-slate-500">
          Bukti arsitektur Federasi-Hibrida: input proyeksi galangan terisolasi per tenant dan hanya diagregasikan jika
          minimal 5 perusahaan berbeda mengisi kompetensi yang sama.
        </p>
      </div>

      {/* Privacy Notice Banner */}
      <div className="bg-sky-50 border-l-4 border-navy rounded-r-xl p-4 flex items-start gap-3 text-xs text-slate-800">
        <ShieldCheck className="w-5 h-5 text-navy shrink-0 mt-0.5" />
        <div>
          <div className="font-bold text-navy mb-0.5">Kontrol Privasi &amp; Isolasi Tenant</div>
          <p>{privacyNotice}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Private Tenant Vault */}
        <section className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-navy flex items-center gap-1.5">
              <EyeOff className="w-4 h-4 text-rose-600" />
              Ruang Privat Perusahaan ({user?.institution_name})
            </h2>
            <span className="text-[11px] font-bold bg-rose-50 text-rose-800 border border-rose-200 px-2 py-0.5 rounded">
              TENANT ISOLATED
            </span>
          </div>

          {!canInput ? (
            <div className="bg-slate-50 border border-dashed border-slate-300 rounded-xl p-5 text-center space-y-2">
              <Lock className="w-8 h-8 text-slate-400 mx-auto" />
              <div className="text-sm font-bold text-slate-700">Akses Rincian Proyeksi Diblokir (Role: {user?.role})</div>
              <p className="text-xs text-slate-500">
                Sesuai kebijakan kerahasiaan galangan kapal, hanya HRD <strong>GALANGAN</strong> atau{" "}
                <strong>PELABUHAN</strong> pemilik data yang dapat melihat &amp; menginput rincian proyeksi tenaga kerja.
                Coba beralih ke peran <strong>[GALANGAN] Pak Hendra</strong> di bar atas!
              </p>
            </div>
          ) : (
            <>
              <form onSubmit={submitForecast} className="space-y-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
                <div className="text-xs font-bold text-navy">Input Proyeksi Kebutuhan Kuartalan Baru</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Kompetensi SKKNI</label>
                    <select
                      value={compId}
                      onChange={(e) => setCompId(Number(e.target.value))}
                      className="w-full border border-slate-300 rounded-lg px-2.5 py-2 text-xs bg-white"
                    >
                      {competencies.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.code} — {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Kuartal</label>
                    <select
                      value={quarter}
                      onChange={(e) => setQuarter(e.target.value)}
                      className="w-full border border-slate-300 rounded-lg px-2.5 py-2 text-xs bg-white"
                    >
                      <option value="2027-Q1">2027-Q1</option>
                      <option value="2027-Q2">2027-Q2</option>
                      <option value="2027-Q3">2027-Q3</option>
                      <option value="2027-Q4">2027-Q4</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Jumlah Orang</label>
                    <input
                      type="number"
                      min={1}
                      max={200}
                      value={headcount}
                      onChange={(e) => setHeadcount(Number(e.target.value))}
                      className="w-full border border-slate-300 rounded-lg px-2.5 py-2 text-xs bg-white"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Catatan Order Book (Hanya Terlihat oleh Perusahaan Anda)
                    </label>
                    <input
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      className="w-full border border-slate-300 rounded-lg px-2.5 py-2 text-xs bg-white"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 bg-navy text-white text-xs font-bold px-4 py-2 rounded-lg hover:bg-navy-light transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Simpan Proyeksi Privat
                </button>
              </form>

              <div className="space-y-2">
                <div className="text-xs font-bold text-slate-700">
                  Proyeksi Privat Milik {user?.institution_name} ({myForecasts.length})
                </div>
                {myForecasts.map((f) => (
                  <div key={f.id} className="border border-slate-200 rounded-lg p-3 text-xs space-y-1">
                    <div className="flex justify-between font-bold text-navy">
                      <span>
                        {f.competency_code} — {f.competency_name}
                      </span>
                      <span className="text-tealmar">{f.headcount_needed} orang</span>
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Kuartal: {f.quarter} • Kota: {f.city}
                    </div>
                    <div className="text-[11px] text-rose-700 bg-rose-50 px-2 py-1 rounded">
                      Catatan Rahasia (Tidak Dipublikasi): {f.notes_private || "-"}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </section>

        {/* Right: Public Aggregated Output (k-Anonymity >= 5) */}
        <section className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-navy">Tampilan Publik / Disnaker (Hasil Privacy Engine)</h2>
            <span className="text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded">
              k-ANONYMITY ≥ 5
            </span>
          </div>
          <p className="text-xs text-slate-500">
            Perhatikan perbedaan langsung: tidak ada nama perusahaan atau catatan kontrak yang bocor. Kompetensi dengan{" "}
            <code>&lt; 5</code> perusahaan penyumbang otomatis dikunci!
          </p>

          <div className="space-y-2.5">
            {publicAggs.map((a) => (
              <div
                key={a.competency_id}
                className={`rounded-lg border p-3 text-xs flex items-center justify-between gap-3 ${
                  a.privacy_locked ? "bg-amber-50/70 border-amber-300" : "bg-slate-50 border-slate-200"
                }`}
              >
                <div>
                  <div className="font-bold text-navy">
                    {a.code} — {a.name}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Penyumbang: <strong>{a.company_count} perusahaan</strong> (ambang: ≥ {a.k_threshold}) • Supply:{" "}
                    {a.supply_graduates} lulusan
                  </div>
                </div>
                {a.privacy_locked ? (
                  <span className="inline-flex items-center gap-1 bg-amber-200 text-amber-950 font-bold px-2.5 py-1 rounded-md shrink-0">
                    <Lock className="w-3.5 h-3.5" />
                    DIKUNCI
                  </span>
                ) : (
                  <span className="bg-navy text-white font-bold px-3 py-1 rounded-md shrink-0">
                    {a.total_demand} org
                  </span>
                )}
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
