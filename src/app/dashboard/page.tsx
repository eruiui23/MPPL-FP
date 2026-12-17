"use client";

import { useEffect, useState, useCallback } from "react";
import { Lock, ShieldCheck } from "lucide-react";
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
      {/* Page Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Analitik Kinerja &amp; Kesenjangan Kompetensi
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Ringkasan capaian indikator penempatan lulusan dan perbandingan pasokan terhadap kebutuhan industri.
          </p>
        </div>
        <div className="inline-flex bg-white border border-slate-200 p-1 rounded-lg shadow-card">
          {["ALL", "Surabaya", "Gresik", "Batam"].map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCity(c)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition ${
                city === c ? "bg-navy text-white shadow-sm" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {c === "ALL" ? "Semua Wilayah" : c}
            </button>
          ))}
        </div>
      </div>

      {/* Subtle Safe Harbor Notice */}
      <div className="bg-white border border-slate-200/90 rounded-xl px-4 py-3 shadow-card flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2.5 text-xs text-slate-600">
          <ShieldCheck className="w-4 h-4 text-tealmar shrink-0" />
          <span>
            <strong className="text-slate-800">Prinsip Safe Harbor:</strong> Angka disajikan secara agregat
            untuk penyelarasan kurikulum dan alokasi pelatihan, bukan pemeringkatan antar-sekolah.
          </span>
        </div>
        {data && (
          <div className="text-xs text-slate-500 tabular-nums">
            Tracer terverifikasi{" "}
            <strong className="text-slate-800">
              {data.mov.counts.verifiedTracers}/{data.mov.counts.totalTracers}
            </strong>{" "}
            · Mitra aktif{" "}
            <strong className="text-slate-800">
              {data.mov.counts.activeIndustry}/{data.mov.counts.totalIndustry}
            </strong>
          </div>
        )}
      </div>

      {/* 5 Key Performance Indicators */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        {data?.mov.indicators.map((ind) => {
          const onTrack6m = ind.higherIsBetter
            ? ind.current >= ind.target6m
            : ind.current <= ind.target6m;
          const delta = Number((ind.current - ind.baseline).toFixed(1));
          const isPositiveMove = ind.higherIsBetter ? delta > 0 : delta < 0;

          return (
            <div
              key={ind.key}
              className="bg-white rounded-xl border border-slate-200/90 p-4 shadow-card flex flex-col justify-between gap-3"
            >
              <div className="text-xs font-medium text-slate-500 leading-snug">{ind.label}</div>
              <div>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
                    {ind.current}
                    <span className="text-xs font-medium text-slate-500 ml-0.5">{ind.unit}</span>
                  </span>
                  <span
                    className={`text-[11px] font-semibold tabular-nums ${
                      isPositiveMove ? "text-emerald-700" : "text-slate-400"
                    }`}
                  >
                    {delta > 0 ? `+${delta}` : delta}
                  </span>
                </div>
                <div className="mt-1.5">
                  <span
                    className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                      onTrack6m
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200/70"
                        : "bg-amber-50 text-amber-800 border border-amber-200/70"
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        onTrack6m ? "bg-emerald-500" : "bg-amber-500"
                      }`}
                    />
                    {onTrack6m ? "Sesuai target 6 bln" : "Dalam progres"}
                  </span>
                </div>
              </div>
              <div className="pt-2.5 border-t border-slate-100 text-[11px] text-slate-500 space-y-0.5 tabular-nums">
                <div className="flex justify-between">
                  <span>Awal</span>
                  <span className="text-slate-700 font-medium">
                    {ind.baseline} {ind.unit}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Target 6 / 12 bln</span>
                  <span className="text-slate-800 font-medium">
                    {ind.higherIsBetter ? "≥" : "≤"}
                    {ind.target6m} / {ind.target12m}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </section>

      {/* Supply vs Demand Gap */}
      <section className="bg-white rounded-xl border border-slate-200/90 shadow-card overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Perbandingan Pasokan Lulusan vs Kebutuhan Industri
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Agregasi kebutuhan industri hanya ditampilkan jika sedikitnya{" "}
              {data?.kAnonymityThreshold || 5} perusahaan berbeda mengisi kompetensi terkait.
            </p>
          </div>
          <div className="flex items-center gap-4 text-[11px] text-slate-500">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-navy" /> Kebutuhan Industri
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-tealmar" /> Pasokan Lulusan
            </span>
          </div>
        </div>

        <div className="divide-y divide-slate-100">
          {data?.demandGap.map((item) => (
            <div key={item.competency_id} className="px-5 py-4 hover:bg-slate-50/60 transition">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-mono text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                    {item.code}
                  </span>
                  <span className="text-sm font-semibold text-slate-900">{item.name}</span>
                  <span className="text-xs text-slate-400">· {item.category}</span>
                </div>
                {item.privacy_locked ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-full">
                    <Lock className="w-3 h-3" />
                    Data ditahan ({item.company_count}/{item.k_threshold} mitra)
                  </span>
                ) : (
                  <span className="text-xs text-slate-600 tabular-nums">
                    {item.company_count} perusahaan ·{" "}
                    <strong className={item.gap! > 0 ? "text-buoy" : "text-tealmar"}>
                      {item.gap! > 0 ? `Defisit ${item.gap} orang` : "Pasokan memadai"}
                    </strong>
                  </span>
                )}
              </div>

              {item.privacy_locked ? (
                <div className="text-xs text-slate-500 bg-slate-50 border border-dashed border-slate-200 rounded-lg px-3.5 py-2.5">
                  Rincian kebutuhan industri untuk kompetensi ini belum ditayangkan demi menjaga kerahasiaan
                  rencana tenaga kerja mitra ({item.company_count} dari minimal {item.k_threshold} perusahaan).
                  Pasokan lulusan terdata: <strong className="text-slate-700">{item.supply_graduates} orang</strong>.
                </div>
              ) : (
                <div className="space-y-2 tabular-nums">
                  <div className="flex items-center gap-3 text-xs">
                    <span className="w-24 text-slate-500">Kebutuhan</span>
                    <div className="flex-1 bg-slate-100 rounded-full h-2.5 overflow-hidden">
                      <div
                        className="bg-navy h-full rounded-full transition-all"
                        style={{ width: `${Math.min(100, ((item.total_demand || 0) / maxBar) * 100)}%` }}
                      />
                    </div>
                    <span className="w-16 text-right font-semibold text-slate-900">
                      {item.total_demand} org
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-xs">
                    <span className="w-24 text-slate-500">Pasokan</span>
                    <div className="flex-1 bg-slate-100 rounded-full h-2.5 overflow-hidden">
                      <div
                        className="bg-tealmar h-full rounded-full transition-all"
                        style={{ width: `${Math.min(100, (item.supply_graduates / maxBar) * 100)}%` }}
                      />
                    </div>
                    <span className="w-16 text-right font-semibold text-tealmar">
                      {item.supply_graduates} org
                    </span>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* City Summary Cards */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {data?.citySummary.map((cs) => (
          <div key={cs.city} className="bg-white rounded-xl border border-slate-200/90 p-4 shadow-card">
            <div className="text-xs font-semibold text-slate-900 mb-3 flex items-center justify-between">
              <span>Klaster {cs.city}</span>
              <span className="text-[11px] font-normal text-slate-400">Aktif</span>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center tabular-nums">
              <div className="bg-slate-50 rounded-lg py-2.5 px-1">
                <div className="text-lg font-bold text-slate-900">{cs.graduates}</div>
                <div className="text-[11px] text-slate-500">Lulusan</div>
              </div>
              <div className="bg-slate-50 rounded-lg py-2.5 px-1">
                <div className="text-lg font-bold text-navy">{cs.openVacancies}</div>
                <div className="text-[11px] text-slate-500">Lowongan</div>
              </div>
              <div className="bg-slate-50 rounded-lg py-2.5 px-1">
                <div className="text-lg font-bold text-tealmar">{cs.verifiedCerts}</div>
                <div className="text-[11px] text-slate-500">Sertifikat</div>
              </div>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
