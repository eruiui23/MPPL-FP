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
          ? `Legalitas NIB/NPSN ${inst.name} disahkan.`
          : `Pengesahan ${inst.name} ditangguhkan.`
      );
      triggerRefresh();
    }
  };

  return (
    <div className="space-y-7 hero-enter">
      <div className="space-y-1 border-b border-rule pb-5">
        <h1 className="text-2xl font-semibold tracking-tight text-ink">Mitra ekosistem &amp; log aktivitas</h1>
        <p className="text-[13px] text-ink-muted max-w-[66ch]">
          Pengesahan legalitas NIB/NPSN mitra untuk mencegah lowongan fiktif serta rekaman aktivitas permanen sesuai UU PDP.
        </p>
      </div>

      {/* Partner Institutions Registry Table */}
      <section className="bg-hull border border-rule rounded-[6px] overflow-hidden">
        <div className="px-5 py-4 border-b border-rule flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-ink flex items-center gap-2">
            <BadgeCheck className="w-4 h-4 text-harbor" />
            Daftar lembaga &amp; perusahaan mitra ({institutions.length})
          </h2>
          {!canVerify && (
            <span className="text-xs text-ink-muted">
              Mode baca — pengesahan NIB dikelola Sekretariat konsorsium
            </span>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="bg-paper border-b border-rule text-[11px] font-medium text-ink-muted">
                <th className="py-2.5 px-4">Institusi</th>
                <th className="py-2.5 px-4">Kategori</th>
                <th className="py-2.5 px-4">Kota</th>
                <th className="py-2.5 px-4">Nomor NIB / NPSN</th>
                <th className="py-2.5 px-4 text-right">Status verifikasi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rule">
              {institutions.map((inst) => (
                <tr
                  key={inst.id}
                  className={inst.is_verified ? "hover:bg-paper/60" : "bg-signal-tint/50 hover:bg-signal-tint"}
                >
                  <td className="py-3 px-4 font-semibold text-ink">{inst.name}</td>
                  <td className="py-3 px-4 text-ink-muted">{inst.type}</td>
                  <td className="py-3 px-4 text-ink-soft">{inst.city}</td>
                  <td className="py-3 px-4 font-mono text-[11px] text-ink-muted">{inst.registration_number}</td>
                  <td className="py-3 px-4 text-right">
                    {canVerify ? (
                      <button
                        type="button"
                        onClick={() => toggleVerify(inst)}
                        className={`px-3 py-1 rounded-[4px] text-[11px] font-medium active:translate-y-px transition ${
                          inst.is_verified
                            ? "bg-harbor-tint text-harbor border border-harbor/25 hover:bg-signal-tint hover:text-signal hover:border-signal/30"
                            : "bg-ink text-white hover:bg-ink-soft"
                        }`}
                      >
                        {inst.is_verified ? "Terverifikasi" : "Sahkan NIB"}
                      </button>
                    ) : (
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-[4px] text-[11px] font-medium ${
                          inst.is_verified
                            ? "bg-harbor-tint text-harbor"
                            : "bg-signal-tint text-signal"
                        }`}
                      >
                        {inst.is_verified ? "Terverifikasi" : "Menunggu"}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Immutable Audit Log */}
      <section className="bg-hull border border-rule rounded-[6px] overflow-hidden">
        <div className="px-5 py-4 border-b border-rule">
          <h2 className="text-sm font-semibold text-ink flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-harbor" />
            Log aktivitas permanen ({logs.length} entri terbaru)
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="bg-paper border-b border-rule text-[11px] font-medium text-ink-muted">
                <th className="py-2.5 px-4">Waktu (UTC)</th>
                <th className="py-2.5 px-4">Pelaku</th>
                <th className="py-2.5 px-4">Aktivitas</th>
                <th className="py-2.5 px-4">Objek</th>
                <th className="py-2.5 px-4">Rincian</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rule">
              {logs.map((l) => (
                <tr key={l.id} className="hover:bg-paper/60 transition-colors">
                  <td className="py-2.5 px-4 font-mono text-[11px] text-ink-muted whitespace-nowrap">
                    {l.created_at}
                  </td>
                  <td className="py-2.5 px-4">
                    <span className="font-medium text-ink">{l.actor_name || "Sistem"}</span>{" "}
                    <span className="text-[10px] text-ink-muted bg-paper border border-rule px-1.5 py-0.5 rounded-[3px]">
                      {l.actor_role}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 font-mono text-[11px] font-medium text-ink">{l.action}</td>
                  <td className="py-2.5 px-4 font-mono text-[11px] text-ink-muted">
                    {l.target_table}#{l.target_id}
                  </td>
                  <td className="py-2.5 px-4 font-mono text-[11px] text-ink-muted max-w-md truncate">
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
