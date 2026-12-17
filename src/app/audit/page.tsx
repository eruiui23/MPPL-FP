"use client";

import { useEffect, useState, useCallback } from "react";
import { BadgeCheck, ShieldCheck, Users } from "lucide-react";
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
  const { user, refreshTick, showToast, triggerRefresh } = useApp();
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
          ? `${inst.name} kini TERVERIFIKASI NIB/NPSN dan dapat mempublikasikan lowongan.`
          : `Status verifikasi ${inst.name} ditangguhkan.`
      );
      triggerRefresh();
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-navy flex items-center gap-2">
          <Users className="w-5 h-5 text-tealmar" />
          Audit Trail Immutable (NFR-08) &amp; Verifikasi Mitra NIB/NPSN (FR-03)
        </h1>
        <p className="text-xs text-slate-500">
          Seluruh aksi krusial (verifikasi NIB, verifikasi sertifikat LSP/BKI, blokir Safety Gate, input demand pool,
          ekspor PP 45/2019, dan sinkronisasi offline) tercatat permanen untuk kepatuhan UU PDP No. 27/2022.
        </p>
      </div>

      {/* Institution NIB Verification */}
      <section className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-navy flex items-center gap-1.5">
            <BadgeCheck className="w-4 h-4 text-tealmar" />
            Daftar Institusi Mitra Pilot ({institutions.length} Entitas Representatif)
          </h2>
          {!canVerify && (
            <span className="text-[11px] text-slate-500">
              Beralih ke peran <strong>[ADMIN]</strong> untuk mengubah status verifikasi NIB/NPSN.
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {institutions.map((inst) => (
            <div
              key={inst.id}
              className={`rounded-lg border p-3 text-xs flex items-center justify-between gap-2 ${
                inst.is_verified ? "border-slate-200 bg-white" : "border-amber-300 bg-amber-50"
              }`}
            >
              <div>
                <div className="font-bold text-navy">{inst.name}</div>
                <div className="text-[11px] text-slate-500">
                  {inst.type} • {inst.city} • <code>{inst.registration_number}</code>
                </div>
              </div>
              {canVerify ? (
                <button
                  type="button"
                  onClick={() => toggleVerify(inst)}
                  className={`px-2.5 py-1 rounded text-[11px] font-bold shrink-0 ${
                    inst.is_verified
                      ? "bg-emerald-100 text-emerald-800 hover:bg-rose-100 hover:text-rose-800"
                      : "bg-navy text-white hover:bg-navy-light"
                  }`}
                >
                  {inst.is_verified ? "Verified" : "Verifikasi NIB"}
                </button>
              ) : (
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-bold shrink-0 ${
                    inst.is_verified ? "bg-emerald-100 text-emerald-800" : "bg-amber-200 text-amber-950"
                  }`}
                >
                  {inst.is_verified ? "VERIFIED" : "PENDING NIB"}
                </span>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Immutable Audit Log */}
      <section className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3">
        <h2 className="text-sm font-bold text-navy flex items-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-tealmar" />
          Jejak Audit Sistem Immutable (Append-Only — {logs.length} Entri Terbaru)
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="bg-navy text-white">
                <th className="p-2.5">Waktu (UTC)</th>
                <th className="p-2.5">Aktor &amp; Role</th>
                <th className="p-2.5">Aksi</th>
                <th className="p-2.5">Target</th>
                <th className="p-2.5">Metadata Audit</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((l) => (
                <tr key={l.id} className="border-b border-slate-200 hover:bg-slate-50">
                  <td className="p-2.5 font-mono text-[11px] text-slate-500 whitespace-nowrap">{l.created_at}</td>
                  <td className="p-2.5">
                    <span className="font-bold text-navy">{l.actor_name || "System"}</span>{" "}
                    <span className="text-[10px] bg-slate-100 px-1.5 py-0.5 rounded font-semibold">{l.actor_role}</span>
                  </td>
                  <td className="p-2.5 font-mono text-[11px] font-bold text-tealmar">{l.action}</td>
                  <td className="p-2.5 font-mono text-[11px] text-slate-600">
                    {l.target_table}#{l.target_id}
                  </td>
                  <td className="p-2.5 font-mono text-[11px] text-slate-500 max-w-md truncate">{l.metadata_json}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
