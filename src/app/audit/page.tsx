"use client";

import { useEffect, useState, useCallback } from "react";
import { BadgeCheck, ShieldCheck } from "lucide-react";
import { useApp } from "@/components/AppContext";

interface AuditLog {
  id: number;
  actor_name: string | null;
  actor_role: string;
  action: string;
  target_table: string;
  target_id: string;
  metadata_json: string;
  created_at: string;
}

interface Institution {
  id: number;
  name: string;
  type: string;
  city: string;
  registration_number: string;
  is_verified: number;
}

export default function AuditPage() {
  const { refreshTick, showToast, triggerRefresh } = useApp();
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [institutions, setInstitutions] = useState<Institution[]>([]);
  const [canVerify, setCanVerify] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/audit", { cache: "no-store" });
      if (res.ok) {
        const d = await res.json();
        setLogs(d.logs || []);
        setInstitutions(d.institutions || []);
        setCanVerify(Boolean(d.canVerifyInstitutions));
      }
    } catch {}
  }, []);

  useEffect(() => {
    load();
  }, [load, refreshTick]);

  const toggleVerify = async (inst: Institution) => {
    const res = await fetch("/api/audit", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ institution_id: inst.id, is_verified: !inst.is_verified }),
    });
    if (res.ok) {
      showToast(
        !inst.is_verified
          ? `${inst.name} kini terverifikasi NIB/NPSN.`
          : `Status verifikasi ${inst.name} ditangguhkan.`
      );
      triggerRefresh();
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900">Mitra Ekosistem &amp; Log Aktivitas</h1>
        <p className="text-xs text-slate-500 mt-1">
          Pengesahan legalitas NIB/NPSN lembaga mitra dan rekaman aktivitas permanen untuk kepatuhan UU PDP.
        </p>
      </div>

      {/* Partner Institutions */}
      <section className="bg-white rounded-xl border border-slate-200/90 p-5 shadow-card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
            <BadgeCheck className="w-4 h-4 text-tealmar" />
            Lembaga &amp; Perusahaan Mitra ({institutions.length})
          </h2>
          {!canVerify && (
            <span className="text-[11px] text-slate-400">
              Mode baca — pengesahan NIB dikelola Sekretariat Konsorsium
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {institutions.map((inst) => (
            <div
              key={inst.id}
              className={`rounded-lg border p-3.5 text-xs flex items-center justify-between gap-2.5 ${
                inst.is_verified ? "border-slate-200/90 bg-white" : "border-amber-200 bg-amber-50/50"
              }`}
            >
              <div className="min-w-0">
                <div className="font-semibold text-slate-900 truncate">{inst.name}</div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  {inst.type} · {inst.city}
                </div>
                <div className="font-mono text-[10px] text-slate-400 mt-0.5">{inst.registration_number}</div>
              </div>
              {canVerify ? (
                <button
                  type="button"
                  onClick={() => toggleVerify(inst)}
                  className={`px-2.5 py-1.5 rounded-md text-[11px] font-semibold shrink-0 transition ${
                    inst.is_verified
                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200"
                      : "bg-navy text-white hover:bg-navy-light"
                  }`}
                >
                  {inst.is_verified ? "Terverifikasi" : "Sahkan NIB"}
                </button>
              ) : (
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-medium shrink-0 ${
                    inst.is_verified
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-amber-100 text-amber-800"
                  }`}
                >
                  {inst.is_verified ? "Terverifikasi" : "Menunggu"}
                </span>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Immutable Audit Log */}
      <section className="bg-white rounded-xl border border-slate-200/90 shadow-card overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200/80">
          <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-tealmar" />
            Log Aktivitas Permanen ({logs.length} entri terakhir)
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-4">Waktu (UTC)</th>
                <th className="py-3 px-4">Pelaku</th>
                <th className="py-3 px-4">Aktivitas</th>
                <th className="py-3 px-4">Objek</th>
                <th className="py-3 px-4">Rincian</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logs.map((l) => (
                <tr key={l.id} className="hover:bg-slate-50/70">
                  <td className="py-2.5 px-4 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                    {l.created_at}
                  </td>
                  <td className="py-2.5 px-4">
                    <span className="font-medium text-slate-900">{l.actor_name || "Sistem"}</span>{" "}
                    <span className="text-[10px] text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                      {l.actor_role}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 font-mono text-[11px] font-medium text-navy">{l.action}</td>
                  <td className="py-2.5 px-4 font-mono text-[11px] text-slate-500">
                    {l.target_table}#{l.target_id}
                  </td>
                  <td className="py-2.5 px-4 font-mono text-[11px] text-slate-500 max-w-md truncate">
                    {l.metadata_json}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
