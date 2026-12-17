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
  const [myForecasts, setMyForecasts] = useState<Forecast[]>([]);
  const [publicAggs, setPublicAggs] = useState<PublicAgg[]>([]);
  const [competencies, setCompetencies] = useState<Array<{ id: number; code: string; name: string }>>([]);

  const [compId, setCompId] = useState(5);
  const [quarter, setQuarter] = useState("2027-Q2");
  const [headcount, setHeadcount] = useState(12);
  const [notes, setNotes] = useState("Estimasi kebutuhan reparasi kapal triwulan berikutnya");

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/demand-forecasts", { cache: "no-store" });
      if (res.ok) {
        const d = await res.json();
        setCanInput(Boolean(d.canInputPrivate));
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
      showToast("Proyeksi kebutuhan tenaga kerja tersimpan di ruang privat perusahaan.");
      triggerRefresh();
    } else {
      showToast(d.error || "Gagal menyimpan proyeksi.");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900">Proyeksi Kebutuhan Tenaga Kerja</h1>
        <p className="text-xs text-slate-500 mt-1">
          Perencanaan kebutuhan SDM industri secara rahasia dengan agregasi anonim lintas perusahaan.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Private Company Space */}
        <section className="bg-white rounded-xl border border-slate-200/90 p-5 shadow-card space-y-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                <EyeOff className="w-4 h-4 text-slate-500" />
                Catatan Proyeksi Privat
              </h2>
              <p className="text-[11px] text-slate-500 mt-0.5">{user?.institution_name}</p>
            </div>
            <span className="text-[11px] font-medium text-slate-600 bg-slate-100 px-2.5 py-0.5 rounded-full">
              Terisolasi per Mitra
            </span>
          </div>

          {!canInput ? (
            <div className="bg-slate-50 border border-dashed border-slate-200 rounded-xl p-6 text-center space-y-2">
              <Lock className="w-6 h-6 text-slate-400 mx-auto" />
              <div className="text-sm font-semibold text-slate-800">Rincian Proyeksi Dilindungi</div>
              <p className="text-xs text-slate-500 leading-relaxed max-w-sm mx-auto">
                Data proyeksi tenaga kerja per perusahaan bersifat rahasia dan hanya dapat diakses oleh akun
                Galangan Kapal atau Operator Pelabuhan pemiliknya. Anda tetap dapat memantau ringkasan agregat
                anonim di sisi kanan.
              </p>
            </div>
          ) : (
            <>
              <form onSubmit={submitForecast} className="space-y-3 bg-slate-50/80 p-4 rounded-xl border border-slate-200/80">
                <div className="text-xs font-semibold text-slate-800">Tambah Rencana Kebutuhan Kuartalan</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-medium text-slate-500 mb-1">Kompetensi SKKNI</label>
                    <select
                      value={compId}
                      onChange={(e) => setCompId(Number(e.target.value))}
                      className="w-full border border-slate-300 rounded-lg px-2.5 py-2 text-xs bg-white focus:outline-none focus:border-navy"
                    >
                      {competencies.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.code} — {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-500 mb-1">Periode Kuartal</label>
                    <select
                      value={quarter}
                      onChange={(e) => setQuarter(e.target.value)}
                      className="w-full border border-slate-300 rounded-lg px-2.5 py-2 text-xs bg-white focus:outline-none focus:border-navy"
                    >
                      <option value="2027-Q1">2027-Q1</option>
                      <option value="2027-Q2">2027-Q2</option>
                      <option value="2027-Q3">2027-Q3</option>
                      <option value="2027-Q4">2027-Q4</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-500 mb-1">Estimasi Kebutuhan</label>
                    <input
                      type="number"
                      min={1}
                      max={200}
                      value={headcount}
                      onChange={(e) => setHeadcount(Number(e.target.value))}
                      className="w-full border border-slate-300 rounded-lg px-2.5 py-2 text-xs bg-white focus:outline-none focus:border-navy"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-medium text-slate-500 mb-1">
                      Catatan Internal (Tidak Pernah Ditampilkan ke Pihak Lain)
                    </label>
                    <input
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      className="w-full border border-slate-300 rounded-lg px-2.5 py-2 text-xs bg-white focus:outline-none focus:border-navy"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 bg-navy text-white text-xs font-semibold px-4 py-2 rounded-lg hover:bg-navy-light transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Simpan ke Ruang Privat
                </button>
              </form>

              <div className="space-y-2.5">
                <div className="text-xs font-semibold text-slate-700">
                  Daftar Proyeksi Internal ({myForecasts.length})
                </div>
                {myForecasts.map((f) => (
                  <div key={f.id} className="border border-slate-200/90 rounded-lg p-3.5 text-xs space-y-1.5">
                    <div className="flex justify-between items-start gap-2">
                      <div>
                        <span className="font-mono text-[10px] text-slate-500 mr-1.5">{f.competency_code}</span>
                        <span className="font-semibold text-slate-900">{f.competency_name}</span>
                      </div>
                      <span className="font-bold text-navy tabular-nums shrink-0">{f.headcount_needed} orang</span>
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {f.quarter} · {f.city}
                    </div>
                    {f.notes_private && (
                      <div className="text-[11px] text-slate-600 bg-slate-50 border border-slate-200/70 px-2.5 py-1.5 rounded">
                        Catatan internal: {f.notes_private}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}
        </section>

        {/* Right: Anonymized Aggregate Pool */}
        <section className="bg-white rounded-xl border border-slate-200/90 p-5 shadow-card space-y-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-tealmar" />
                Ringkasan Agregat Anonim
              </h2>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Angka kolektif terbuka bila minimal 5 perusahaan berkontribusi
              </p>
            </div>
            <span className="text-[11px] font-medium text-tealmar bg-tealmar-light border border-teal-200/70 px-2.5 py-0.5 rounded-full">
              k-Anonymity ≥ 5
            </span>
          </div>

          <div className="space-y-2.5">
            {publicAggs.map((a) => (
              <div
                key={a.competency_id}
                className={`rounded-lg border p-3.5 text-xs flex items-center justify-between gap-3 ${
                  a.privacy_locked
                    ? "bg-slate-50 border-dashed border-amber-300/80"
                    : "bg-white border-slate-200/90"
                }`}
              >
                <div className="space-y-0.5">
                  <div className="font-semibold text-slate-900">
                    <span className="font-mono text-[10px] text-slate-400 mr-1.5">{a.code}</span>
                    {a.name}
                  </div>
                  <div className="text-[11px] text-slate-500 tabular-nums">
                    {a.company_count} perusahaan berkontribusi (ambang ≥ {a.k_threshold}) · Pasokan{" "}
                    {a.supply_graduates} lulusan
                  </div>
                </div>
                {a.privacy_locked ? (
                  <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-800 border border-amber-200 font-medium px-2.5 py-1 rounded-md shrink-0 text-[11px]">
                    <Lock className="w-3 h-3" />
                    Ditahan
                  </span>
                ) : (
                  <span className="bg-navy text-white font-semibold px-3 py-1 rounded-md shrink-0 tabular-nums">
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
