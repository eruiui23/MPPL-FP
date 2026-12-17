"use client";

import { useEffect, useState, useCallback } from "react";
import { BarChart3, Lock, ShieldCheck, TrendingUp } from "lucide-react";
import { useApp } from "@/components/AppContext";

interface MovIndicator {
  key: string;
  label: string;
  unit: string;
  baseline: number;
  current: number;
  target6m: number;
  target12m: number;
  higherIsBetter: boolean;
}

interface GapItem {
  competency_id: number;
  code: string;
  name: string;
  category: string;
  company_count: number;
  k_threshold: number;
  privacy_locked: boolean;
  total_demand: number | null;
  supply_graduates: number;
  gap: number | null;
}

interface DashboardData {
  city: string;
  safeHarborPolicy: string;
  kAnonymityThreshold: number;
  mov: {
    counts: {
      totalGrads: number;
      uniqueRespondents: number;
      verifiedTracers: number;
      totalTracers: number;
      activeIndustry: number;
      totalIndustry: number;
    };
    indicators: MovIndicator[];
  };
  demandGap: GapItem[];
  citySummary: Array<{ city: string; graduates: number; openVacancies: number; verifiedCerts: number }>;
}

export default function DashboardPage() {
  const { refreshTick } = useApp();
  const [city, setCity] = useState("ALL");
  const [data, setData] = useState<DashboardData | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/analytics/dashboard?city=${city}`, { cache: "no-store" });
      if (res.ok) setData(await res.json());
    } catch {}
  }, [city]);

  useEffect(() => {
    load();
  }, [load, refreshTick]);

  const maxBar = Math.max(
    10,
    ...(data?.demandGap.map((d) => Math.max(d.total_demand || 0, d.supply_graduates)) || [10])
  );

  return (
    <div className="space-y-6">
      {/* Header & City Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-navy flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-tealmar" />
            Dashboard MOV &amp; Kesenjangan Kompetensi (FR-09 / US-11)
          </h1>
          <p className="text-xs text-slate-500">
            Pemantauan capaian 5 indikator MOV terhadap baseline serta agregat Supply vs Demand maritim.
          </p>
        </div>
        <div className="flex items-center gap-1.5 bg-white border border-slate-200 p-1 rounded-lg shadow-sm">
          {["ALL", "Surabaya", "Gresik", "Batam"].map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCity(c)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition ${
                city === c ? "bg-navy text-white" : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              {c === "ALL" ? "Semua 3 Kota" : c}
            </button>
          ))}
        </div>
      </div>

      {/* Safe Harbor Banner */}
      <div className="bg-emerald-50 border-l-4 border-emerald-600 rounded-r-xl p-4 flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
        <div className="text-xs text-emerald-950 space-y-1">
          <div className="font-bold">Kebijakan Safe Harbor Aktif (Perlindungan SMK &amp; Kampus Vokasi)</div>
          <p>
            {data?.safeHarborPolicy ||
              "Dashboard menyajikan tren kesenjangan kompetensi untuk penyelarasan kurikulum dan dukungan pelatihan — tanpa pemeringkatan negatif/hukuman antar-sekolah."}
          </p>
        </div>
      </div>

      {/* 5 MOV KPI Cards */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-navy flex items-center gap-1.5">
            <TrendingUp className="w-4 h-4 text-tealmar" />
            Progres 5 Indikator MOV (Real-Time dari SQLite)
          </h2>
          {data && (
            <span className="text-xs text-slate-500">
              Tracer terverifikasi: <strong>{data.mov.counts.verifiedTracers}/{data.mov.counts.totalTracers}</strong> •
              Industri aktif: <strong>{data.mov.counts.activeIndustry}/{data.mov.counts.totalIndustry}</strong>
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {data?.mov.indicators.map((ind) => {
            const onTrack6m = ind.higherIsBetter
              ? ind.current >= ind.target6m
              : ind.current <= ind.target6m;
            const improved = ind.higherIsBetter
              ? ind.current > ind.baseline
              : ind.current < ind.baseline;
            return (
              <div key={ind.key} className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-2">
                <div className="text-[11px] font-semibold text-slate-500 leading-tight min-h-[30px]">
                  {ind.label}
                </div>
                <div className="flex items-baseline justify-between">
                  <span className="text-2xl font-extrabold text-navy">
                    {ind.current}
                    <span className="text-xs font-semibold ml-0.5">{ind.unit}</span>
                  </span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      onTrack6m
                        ? "bg-emerald-100 text-emerald-800"
                        : improved
                        ? "bg-amber-100 text-amber-800"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {onTrack6m ? "Capai Target 6 Bln" : improved ? "Membaik" : "Perlu Dorongan"}
                  </span>
                </div>
                <div className="text-[11px] text-slate-500 border-t border-slate-100 pt-2 space-y-0.5">
                  <div className="flex justify-between">
                    <span>Baseline:</span>
                    <span className="font-semibold text-slate-700">
                      {ind.baseline} {ind.unit}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Target 6 / 12 bln:</span>
                    <span className="font-semibold text-tealmar">
                      {ind.higherIsBetter ? "≥" : "≤"}
                      {ind.target6m} / {ind.target12m} {ind.unit}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Supply vs Demand Gap with k-Anonymity */}
      <section className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-navy">
              Peta Kesenjangan Kompetensi: Supply Lulusan vs Demand Industri Anonim
            </h2>
            <p className="text-xs text-slate-500">
              Aturan <strong>k-Anonymity (min. {data?.kAnonymityThreshold || 5} perusahaan)</strong>: angka kebutuhan
              hanya tampil jika minimal 5 perusahaan berbeda mengisi kompetensi terkait. Nama perusahaan tidak pernah dibuka.
            </p>
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-semibold bg-amber-50 text-amber-900 border border-amber-200 px-2.5 py-1 rounded-md">
            <Lock className="w-3.5 h-3.5" />
            Proteksi Order Book Aktif
          </span>
        </div>

        <div className="space-y-3">
          {data?.demandGap.map((item) => (
            <div
              key={item.competency_id}
              className={`rounded-xl border p-4 ${
                item.privacy_locked ? "bg-slate-50 border-dashed border-amber-300" : "bg-white border-slate-200"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <div>
                  <span className="text-[11px] font-mono bg-navy/10 text-navy px-2 py-0.5 rounded mr-2">
                    {item.code}
                  </span>
                  <span className="font-bold text-sm text-navy">{item.name}</span>
                  <span className="text-xs text-slate-500 ml-2">({item.category})</span>
                </div>
                {item.privacy_locked ? (
                  <span className="inline-flex items-center gap-1 text-xs font-bold bg-amber-100 text-amber-900 px-2.5 py-1 rounded-full">
                    <Lock className="w-3.5 h-3.5" />
                    Terkunci Privasi ({item.company_count}/{item.k_threshold} perusahaan)
                  </span>
                ) : (
                  <span className="text-xs font-bold bg-emerald-100 text-emerald-800 px-2.5 py-1 rounded-full">
                    Lolos k-Anonymity ({item.company_count} perusahaan) • Gap: {item.gap! > 0 ? `+${item.gap} kurang` : "Cukup"}
                  </span>
                )}
              </div>

              {item.privacy_locked ? (
                <div className="text-xs text-amber-900 bg-amber-50/80 rounded-lg p-2.5">
                  Angka agregat kebutuhan industri disembunyikan otomatis oleh <strong>Privacy Engine</strong> karena
                  baru <strong>{item.company_count}</strong> perusahaan yang menginput (di bawah ambang{" "}
                  <code>k = {item.k_threshold}</code>). Supply lulusan tercatat: <strong>{item.supply_graduates} orang</strong>.
                </div>
              ) : (
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="w-28 text-slate-600 font-medium">Demand Industri:</span>
                    <div className="flex-1 bg-slate-100 rounded-full h-4 overflow-hidden">
                      <div
                        className="bg-navy h-full rounded-full"
                        style={{ width: `${Math.min(100, ((item.total_demand || 0) / maxBar) * 100)}%` }}
                      />
                    </div>
                    <span className="w-20 text-right font-bold text-navy">{item.total_demand} org</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="w-28 text-slate-600 font-medium">Supply Lulusan:</span>
                    <div className="flex-1 bg-slate-100 rounded-full h-4 overflow-hidden">
                      <div
                        className="bg-tealmar h-full rounded-full"
                        style={{ width: `${Math.min(100, (item.supply_graduates / maxBar) * 100)}%` }}
                      />
                    </div>
                    <span className="w-20 text-right font-bold text-tealmar">{item.supply_graduates} org</span>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* City Pilot Summary */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {data?.citySummary.map((cs) => (
          <div key={cs.city} className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
            <div className="font-bold text-navy text-sm mb-2">Klaster Pilot: {cs.city}</div>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="bg-slate-50 rounded-lg p-2">
                <div className="text-lg font-extrabold text-navy">{cs.graduates}</div>
                <div className="text-[11px] text-slate-500">Lulusan</div>
              </div>
              <div className="bg-slate-50 rounded-lg p-2">
                <div className="text-lg font-extrabold text-tealmar">{cs.openVacancies}</div>
                <div className="text-[11px] text-slate-500">Lowongan</div>
              </div>
              <div className="bg-slate-50 rounded-lg p-2">
                <div className="text-lg font-extrabold text-emerald-700">{cs.verifiedCerts}</div>
                <div className="text-[11px] text-slate-500">Sert. Valid</div>
              </div>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
