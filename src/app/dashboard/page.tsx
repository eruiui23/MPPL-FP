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
    <div className="space-y-7 hero-enter">
      {/* Page Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-rule pb-5">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-ink">
            Analitik kinerja &amp; kesenjangan kompetensi
          </h1>
          <p className="text-[13px] text-ink-muted max-w-[68ch]">
            Capaian lima indikator penempatan lulusan terhadap baseline awal serta perbandingan pasokan
            tenaga kerja dan kebutuhan industri secara agregat.
          </p>
        </div>

        <div className="inline-flex bg-hull border border-rule p-0.5 rounded-[5px]">
          {["ALL", "Surabaya", "Gresik", "Batam"].map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCity(c)}
              className={`px-3 py-1.5 rounded-[4px] text-xs font-medium transition-colors ${
                city === c ? "bg-ink text-white" : "text-ink-muted hover:text-ink"
              }`}
            >
              {c === "ALL" ? "Semua wilayah" : c}
            </button>
          ))}
        </div>
      </div>

      {/* Unified 5-Column KPI Ledger Strip */}
      <section className="bg-hull border border-rule rounded-[6px] overflow-hidden">
        <div className="px-5 py-3 bg-paper/70 border-b border-rule flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-ink-soft">
            <ShieldCheck className="w-4 h-4 text-harbor shrink-0" />
            <span>
              Safe Harbor aktif: data agregat digunakan untuk penyelarasan kurikulum tanpa pemeringkatan antar-sekolah.
            </span>
          </div>
          {data && (
            <div className="text-ink-muted tabular-nums">
              Tracer terverifikasi <strong className="text-ink">{data.mov.counts.verifiedTracers}/{data.mov.counts.totalTracers}</strong>, mitra aktif <strong className="text-ink">{data.mov.counts.activeIndustry}/{data.mov.counts.totalIndustry}</strong>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-rule">
          {data?.mov.indicators.map((ind) => {
            const onTrack6m = ind.higherIsBetter
              ? ind.current >= ind.target6m
              : ind.current <= ind.target6m;
            const delta = Number((ind.current - ind.baseline).toFixed(1));
            const improved = ind.higherIsBetter ? delta > 0 : delta < 0;
            const pctFill = ind.higherIsBetter
              ? Math.min(100, Math.round((ind.current / ind.target12m) * 100))
              : Math.min(100, Math.round((ind.target12m / Math.max(0.5, ind.current)) * 100));

            return (
              <div key={ind.key} className="p-4 flex flex-col justify-between gap-3">
                <div className="text-xs text-ink-muted leading-snug">{ind.label}</div>
                <div className="space-y-2">
                  <div className="flex items-baseline justify-between gap-2 tabular-nums">
                    <span className="text-2xl font-semibold tracking-tight text-ink">
                      {ind.current}
                      <span className="text-xs font-normal text-ink-muted ml-0.5">{ind.unit}</span>
                    </span>
                    <span className={`text-xs font-medium ${improved ? "text-harbor" : "text-ink-muted"}`}>
                      {delta > 0 ? `+${delta}` : delta}
                    </span>
                  </div>
                  <div className="h-1.5 bg-paper rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${onTrack6m ? "bg-harbor" : "bg-signal"}`}
                      style={{ width: `${pctFill}%` }}
                    />
                  </div>
                </div>
                <div className="text-[11px] text-ink-muted space-y-0.5 tabular-nums pt-1">
                  <div className="flex justify-between">
                    <span>Baseline</span>
                    <span className="text-ink-soft font-medium">
                      {ind.baseline} {ind.unit}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Target 6 / 12 bln</span>
                    <span className="text-ink font-medium">
                      {ind.higherIsBetter ? "≥" : "≤"}{ind.target6m} / {ind.target12m}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Supply vs Demand Precision Ledger */}
      <section className="bg-hull border border-rule rounded-[6px] overflow-hidden">
        <div className="px-5 py-4 border-b border-rule flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-ink">
              Pasokan lulusan dibanding kebutuhan industri
            </h2>
            <p className="text-xs text-ink-muted mt-0.5">
              Agregat kebutuhan industri hanya ditayangkan jika sedikitnya {data?.kAnonymityThreshold || 5} perusahaan berbeda menginput proyeksi.
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs text-ink-muted">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-[2px] bg-ink" /> Kebutuhan industri
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-[2px] bg-harbor" /> Pasokan lulusan
            </span>
          </div>
        </div>

        <div className="divide-y divide-rule">
          {data?.demandGap.map((item) => (
            <div
              key={item.competency_id}
              className={`px-5 py-4 ${item.privacy_locked ? "privacy-hatch" : "hover:bg-paper/60"} transition-colors`}
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
                <div className="flex flex-wrap items-baseline gap-2">
                  <span className="font-mono text-xs text-ink-muted">{item.code}</span>
                  <span className="text-sm font-semibold text-ink">{item.name}</span>
                  <span className="text-xs text-ink-muted">({item.category})</span>
                </div>
                {item.privacy_locked ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-signal bg-hull border border-signal/30 px-2.5 py-0.5 rounded-[4px] tabular-nums">
                    <Lock className="w-3 h-3" />
                    Ditahan ({item.company_count} dari {item.k_threshold} perusahaan)
                  </span>
                ) : (
                  <span className="text-xs text-ink-muted tabular-nums">
                    {item.company_count} perusahaan,{" "}
                    <strong className={item.gap! > 0 ? "text-signal" : "text-harbor"}>
                      {item.gap! > 0 ? `defisit ${item.gap} orang` : "pasokan mencukupi"}
                    </strong>
                  </span>
                )}
              </div>

              {item.privacy_locked ? (
                <p className="text-xs text-ink-soft bg-hull/90 border border-rule rounded-[5px] px-3.5 py-2.5">
                  Angka kebutuhan disembunyikan otomatis demi melindungi rencana tenaga kerja mitra. Pasokan lulusan terdata saat ini: <strong className="text-ink">{item.supply_graduates} orang</strong>.
                </p>
              ) : (
                <div className="space-y-2 tabular-nums">
                  <div className="flex items-center gap-3 text-xs">
                    <span className="w-24 text-ink-muted">Kebutuhan</span>
                    <div className="flex-1 bg-paper h-2.5 rounded-[2px] overflow-hidden border border-rule/60">
                      <div
                        className="bg-ink h-full"
                        style={{ width: `${Math.min(100, ((item.total_demand || 0) / maxBar) * 100)}%` }}
                      />
                    </div>
                    <span className="w-16 text-right font-semibold text-ink">{item.total_demand} org</span>
                  </div>
                  <div className="flex items-center gap-3 text-xs">
                    <span className="w-24 text-ink-muted">Pasokan</span>
                    <div className="flex-1 bg-paper h-2.5 rounded-[2px] overflow-hidden border border-rule/60">
                      <div
                        className="bg-harbor h-full"
                        style={{ width: `${Math.min(100, (item.supply_graduates / maxBar) * 100)}%` }}
                      />
                    </div>
                    <span className="w-16 text-right font-semibold text-harbor">{item.supply_graduates} org</span>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Regional Breakdown Strip */}
      <section className="bg-hull border border-rule rounded-[6px] grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-rule">
        {data?.citySummary.map((cs) => (
          <div key={cs.city} className="p-5 flex items-center justify-between gap-4 tabular-nums">
            <div>
              <div className="text-sm font-semibold text-ink">{cs.city}</div>
              <div className="text-xs text-ink-muted mt-0.5">Klaster pilot aktif</div>
            </div>
            <div className="flex gap-5 text-right">
              <div>
                <div className="text-base font-semibold text-ink">{cs.graduates}</div>
                <div className="text-[11px] text-ink-muted">Lulusan</div>
              </div>
              <div>
                <div className="text-base font-semibold text-ink">{cs.openVacancies}</div>
                <div className="text-[11px] text-ink-muted">Lowongan</div>
              </div>
              <div>
                <div className="text-base font-semibold text-harbor">{cs.verifiedCerts}</div>
                <div className="text-[11px] text-ink-muted">Sert. sah</div>
              </div>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
