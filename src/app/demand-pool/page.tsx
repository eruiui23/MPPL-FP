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
      showToast("Proyeksi kebutuhan tenaga kerja disimpan pada ruang privat perusahaan.");
      triggerRefresh();
    } else {
      showToast(d.error || "Gagal menyimpan proyeksi.");
    }
  };

  return (
    <div className="space-y-7 hero-enter">
      <div className="space-y-1 border-b border-rule pb-5">
        <h1 className="text-2xl font-semibold tracking-tight text-ink">Proyeksi tenaga kerja</h1>
        <p className="text-[13px] text-ink-muted max-w-[68ch]">
          Rencana kebutuhan SDM perusahaan disimpan terisolasi per mitra dan hanya diagregasikan secara
          anonim ketika sedikitnya lima perusahaan berkontribusi pada kompetensi yang sama.
        </p>
      </div>

      {/* Unified Split Registry Container */}
      <div className="bg-hull border border-rule rounded-[6px] grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-rule">
        {/* Left: Private Company Partition */}
        <section className="p-5 sm:p-6 space-y-5">
          <div className="flex items-start justify-between gap-2 pb-3 border-b border-rule">
            <div>
              <h2 className="text-sm font-semibold text-ink flex items-center gap-2">
                <EyeOff className="w-4 h-4 text-ink-muted" />
                Ruang privat perusahaan
              </h2>
              <p className="text-xs text-ink-muted mt-0.5">{user?.institution_name}</p>
            </div>
            <span className="text-[11px] font-medium text-ink-muted bg-paper border border-rule px-2 py-0.5 rounded-[4px]">
              Partisi terisolasi
            </span>
          </div>

          {!canInput ? (
            <div className="privacy-hatch border border-rule rounded-[5px] p-6 text-center space-y-2">
              <Lock className="w-5 h-5 text-ink-muted mx-auto" />
              <div className="text-sm font-semibold text-ink">Rincian proyeksi tidak dapat diakses</div>
              <p className="text-xs text-ink-muted leading-relaxed max-w-sm mx-auto">
                Data proyeksi tenaga kerja per perusahaan bersifat rahasia bagi Galangan Kapal dan Operator
                Pelabuhan pemiliknya. Anda tetap dapat membaca agregat anonim di sisi kanan.
              </p>
            </div>
          ) : (
            <>
              <form onSubmit={submitForecast} className="space-y-3 bg-paper p-4 rounded-[5px] border border-rule">
                <div className="text-xs font-semibold text-ink">Catat kebutuhan kuartalan</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="sm:col-span-2">
                    <label htmlFor="dp-comp" className="block text-xs font-medium text-ink-muted mb-1">
                      Kompetensi SKKNI
                    </label>
                    <select
                      id="dp-comp"
                      value={compId}
                      onChange={(e) => setCompId(Number(e.target.value))}
                      className="w-full border border-rule rounded-[5px] px-2.5 py-2 text-xs bg-hull text-ink"
                    >
                      {competencies.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.code} - {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="dp-qtr" className="block text-xs font-medium text-ink-muted mb-1">
                      Kuartal
                    </label>
                    <select
                      id="dp-qtr"
                      value={quarter}
                      onChange={(e) => setQuarter(e.target.value)}
                      className="w-full border border-rule rounded-[5px] px-2.5 py-2 text-xs bg-hull text-ink"
                    >
                      <option value="2027-Q1">2027-Q1</option>
                      <option value="2027-Q2">2027-Q2</option>
                      <option value="2027-Q3">2027-Q3</option>
                      <option value="2027-Q4">2027-Q4</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="dp-cnt" className="block text-xs font-medium text-ink-muted mb-1">
                      Jumlah tenaga kerja
                    </label>
                    <input
                      id="dp-cnt"
                      type="number"
                      min={1}
                      max={200}
                      value={headcount}
                      onChange={(e) => setHeadcount(Number(e.target.value))}
                      className="w-full border border-rule rounded-[5px] px-2.5 py-2 text-xs bg-hull text-ink tabular-nums"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="dp-note" className="block text-xs font-medium text-ink-muted mb-1">
                      Catatan internal perusahaan (tidak dipublikasikan)
                    </label>
                    <input
                      id="dp-note"
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      className="w-full border border-rule rounded-[5px] px-2.5 py-2 text-xs bg-hull text-ink"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 bg-ink text-white text-xs font-medium px-4 py-2 rounded-[5px] hover:bg-ink-soft active:translate-y-px transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Simpan proyeksi
                </button>
              </form>

              <div className="divide-y divide-rule border-t border-rule">
                {myForecasts.map((f) => (
                  <div key={f.id} className="py-3.5 text-xs space-y-1">
                    <div className="flex justify-between items-baseline gap-2">
                      <div>
                        <span className="font-mono text-[11px] text-ink-muted mr-1.5">{f.competency_code}</span>
                        <span className="font-semibold text-ink">{f.competency_name}</span>
                      </div>
                      <span className="font-semibold text-ink tabular-nums shrink-0">
                        {f.headcount_needed} org
                      </span>
                    </div>
                    <div className="text-ink-muted">
                      {f.quarter}, {f.city}
                    </div>
                    {f.notes_private && (
                      <div className="text-ink-soft bg-paper px-2.5 py-1.5 rounded-[4px] border border-rule/70">
                        Catatan privat: {f.notes_private}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}
        </section>

        {/* Right: Public Anonymized Aggregate */}
        <section className="p-5 sm:p-6 space-y-4">
          <div className="flex items-start justify-between gap-2 pb-3 border-b border-rule">
            <div>
              <h2 className="text-sm font-semibold text-ink flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-harbor" />
                Agregat anonim lintas perusahaan
              </h2>
              <p className="text-xs text-ink-muted mt-0.5">
                Identitas penyumbang tidak pernah ditampilkan pada agregasi
              </p>
            </div>
            <span className="text-[11px] font-medium text-harbor bg-harbor-tint border border-harbor/25 px-2 py-0.5 rounded-[4px]">
              Ambang k ≥ 5
            </span>
          </div>

          <div className="divide-y divide-rule">
            {publicAggs.map((a) => (
              <div
                key={a.competency_id}
                className={`py-3.5 px-3 -mx-3 rounded-[4px] text-xs flex items-center justify-between gap-3 ${
                  a.privacy_locked ? "privacy-hatch" : ""
                }`}
              >
                <div className="space-y-0.5">
                  <div className="font-semibold text-ink">
                    <span className="font-mono text-[11px] text-ink-muted mr-1.5">{a.code}</span>
                    {a.name}
                  </div>
                  <div className="text-ink-muted tabular-nums">
                    {a.company_count} perusahaan (minimal {a.k_threshold}), pasokan {a.supply_graduates} lulusan
                  </div>
                </div>
                {a.privacy_locked ? (
                  <span className="inline-flex items-center gap-1 bg-hull text-signal border border-signal/35 font-medium px-2.5 py-1 rounded-[4px] shrink-0 text-[11px]">
                    <Lock className="w-3 h-3" />
                    Ditahan
                  </span>
                ) : (
                  <span className="bg-ink text-white font-semibold px-3 py-1 rounded-[4px] shrink-0 tabular-nums">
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
