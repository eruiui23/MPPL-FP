"use client";

import { useEffect, useState, useCallback } from "react";
import { CheckCircle2, Plus, ShieldCheck, XCircle } from "lucide-react";
import { useApp } from "@/components/AppContext";

interface CertItem {
  id: number;
  graduate_name: string;
  nim_nisn: string;
  school_name: string;
  city: string;
  cert_type: string;
  cert_number: string;
  issued_date: string;
  valid_until: string;
  status: string;
  issuer_name: string;
}

export default function SertifikasiPage() {
  const { user, refreshTick, showToast, triggerRefresh } = useApp();
  const [certs, setCerts] = useState<CertItem[]>([]);
  const [canVerify, setCanVerify] = useState(false);

  const [certType, setCertType] = useState("K3_MARITIM");
  const [certNumber, setCertNumber] = useState("BKI-K3-2026-9921");
  const [validUntil, setValidUntil] = useState("2028-12-31");

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/certifications", { cache: "no-store" });
      if (res.ok) {
        const d = await res.json();
        setCerts(d.certifications || []);
        setCanVerify(Boolean(d.canVerify));
      }
    } catch {}
  }, []);

  useEffect(() => {
    load();
  }, [load, refreshTick]);

  const submitCert = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/certifications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cert_type: certType, cert_number: certNumber, valid_until: validUntil }),
    });
    const d = await res.json();
    if (res.ok) {
      showToast("Pengajuan sertifikat diterima dan masuk antrean verifikasi LSP/BKI.");
      triggerRefresh();
    } else {
      showToast(d.error || "Gagal mengajukan sertifikat.");
    }
  };

  const verifyCert = async (id: number, status: "VERIFIED" | "REJECTED") => {
    const res = await fetch("/api/certifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    const d = await res.json();
    if (res.ok) {
      showToast(
        status === "VERIFIED"
          ? "Sertifikat disahkan oleh LSP/BKI. Status keselamatan peserta kini aktif."
          : "Sertifikat ditolak dan dicatat pada log aktivitas."
      );
      triggerRefresh();
    } else {
      showToast(d.error || "Gagal memproses verifikasi.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Sertifikasi Keselamatan &amp; Profesi (K3 / BKI / BNSP)
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Pemantauan masa berlaku dan pengesahan nomor registrasi sertifikat oleh asesor resmi LSP &amp; BKI.
          </p>
        </div>
        {canVerify && (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-tealmar bg-tealmar-light border border-teal-200 px-3 py-1 rounded-full">
            <ShieldCheck className="w-3.5 h-3.5" />
            Otoritas Verifikasi Aktif
          </span>
        )}
      </div>

      {/* Graduate Claim Form */}
      {user?.role === "LULUSAN" && (
        <form
          onSubmit={submitCert}
          className="bg-white rounded-xl border border-slate-200/90 p-5 shadow-card grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
        >
          <div>
            <label className="block text-[11px] font-medium text-slate-500 mb-1">Jenis Sertifikat</label>
            <select
              value={certType}
              onChange={(e) => setCertType(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-2.5 py-2 text-xs bg-white focus:outline-none focus:border-navy"
            >
              <option value="K3_MARITIM">K3 Maritim</option>
              <option value="BKI">BKI</option>
              <option value="BNSP">BNSP</option>
              <option value="BST">BST</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-500 mb-1">Nomor Registrasi</label>
            <input
              type="text"
              required
              value={certNumber}
              onChange={(e) => setCertNumber(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-2.5 py-2 text-xs font-mono focus:outline-none focus:border-navy"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-500 mb-1">Berlaku Hingga</label>
            <input
              type="date"
              value={validUntil}
              onChange={(e) => setValidUntil(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-2.5 py-2 text-xs focus:outline-none focus:border-navy"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 bg-navy text-white text-xs font-semibold px-4 py-2 rounded-lg hover:bg-navy-light transition"
          >
            <Plus className="w-3.5 h-3.5" />
            Ajukan Verifikasi
          </button>
        </form>
      )}

      {/* Certifications Table */}
      <div className="bg-white rounded-xl border border-slate-200/90 shadow-card overflow-x-auto">
        <table className="w-full text-xs text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <th className="py-3 px-4">Pemegang Sertifikat</th>
              <th className="py-3 px-4">Jenis &amp; Nomor</th>
              <th className="py-3 px-4">Masa Berlaku</th>
              <th className="py-3 px-4 text-center">Status</th>
              {canVerify && <th className="py-3 px-4 text-right">Pengesahan</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {certs.map((c) => (
              <tr key={c.id} className="hover:bg-slate-50/70">
                <td className="py-3.5 px-4">
                  <div className="font-semibold text-slate-900">{c.graduate_name}</div>
                  <div className="text-[11px] text-slate-500">
                    {c.school_name} · {c.city}
                  </div>
                </td>
                <td className="py-3.5 px-4">
                  <div className="font-medium text-slate-800">{c.cert_type}</div>
                  <div className="font-mono text-[11px] text-slate-500">{c.cert_number}</div>
                </td>
                <td className="py-3.5 px-4 tabular-nums">
                  <div className="font-medium text-slate-800">s.d. {c.valid_until}</div>
                  <div className="text-[11px] text-slate-400">Terbit {c.issued_date}</div>
                </td>
                <td className="py-3.5 px-4 text-center">
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium ${
                      c.status === "VERIFIED"
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200/70"
                        : c.status === "PENDING"
                        ? "bg-amber-50 text-amber-800 border border-amber-200/70"
                        : "bg-rose-50 text-rose-700 border border-rose-200/70"
                    }`}
                  >
                    {c.status === "VERIFIED"
                      ? "Terverifikasi"
                      : c.status === "PENDING"
                      ? "Menunggu"
                      : c.status === "EXPIRED"
                      ? "Kedaluwarsa"
                      : "Ditolak"}
                  </span>
                </td>
                {canVerify && (
                  <td className="py-3.5 px-4 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      {c.status !== "VERIFIED" && (
                        <button
                          type="button"
                          onClick={() => verifyCert(c.id, "VERIFIED")}
                          className="inline-flex items-center gap-1 bg-tealmar text-white px-2.5 py-1.5 rounded-md font-medium hover:bg-teal-800 transition"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Sahkan
                        </button>
                      )}
                      {c.status !== "REJECTED" && (
                        <button
                          type="button"
                          onClick={() => verifyCert(c.id, "REJECTED")}
                          className="inline-flex items-center gap-1 bg-white border border-slate-300 text-rose-700 px-2.5 py-1.5 rounded-md font-medium hover:bg-rose-50 transition"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          Tolak
                        </button>
                      )}
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
