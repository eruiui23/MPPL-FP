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
      showToast("Pengajuan sertifikat masuk ke antrean verifikasi LSP/BKI.");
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
          ? "Sertifikat disahkan oleh asesor LSP/BKI."
          : "Sertifikat ditolak dan dicatat pada log aktivitas."
      );
      triggerRefresh();
    } else {
      showToast(d.error || "Gagal memproses pengesahan.");
    }
  };

  return (
    <div className="space-y-7 hero-enter">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-rule pb-5">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-ink">
            Sertifikasi keselamatan &amp; profesi (K3, BKI, BNSP)
          </h1>
          <p className="text-[13px] text-ink-muted max-w-[66ch]">
            Pelacakan masa berlaku dan pengesahan nomor registrasi sertifikat oleh otoritas tunggal LSP dan BKI.
          </p>
        </div>
        {canVerify && (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-harbor bg-harbor-tint border border-harbor/25 px-3 py-1 rounded-[4px]">
            <ShieldCheck className="w-3.5 h-3.5" />
            Otoritas verifikasi aktif
          </span>
        )}
      </div>

      {/* Graduate Claim Form */}
      {user?.role === "LULUSAN" && (
        <form
          onSubmit={submitCert}
          className="bg-hull border border-rule rounded-[6px] p-5 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
        >
          <div>
            <label htmlFor="cert-type" className="block text-xs font-medium text-ink-muted mb-1">
              Jenis sertifikat
            </label>
            <select
              id="cert-type"
              value={certType}
              onChange={(e) => setCertType(e.target.value)}
              className="w-full border border-rule rounded-[5px] px-2.5 py-2 text-xs bg-hull text-ink"
            >
              <option value="K3_MARITIM">K3 Maritim</option>
              <option value="BKI">BKI</option>
              <option value="BNSP">BNSP</option>
              <option value="BST">BST</option>
            </select>
          </div>
          <div>
            <label htmlFor="cert-no" className="block text-xs font-medium text-ink-muted mb-1">
              Nomor registrasi
            </label>
            <input
              id="cert-no"
              type="text"
              required
              value={certNumber}
              onChange={(e) => setCertNumber(e.target.value)}
              className="w-full border border-rule rounded-[5px] px-2.5 py-2 text-xs font-mono bg-hull text-ink"
            />
          </div>
          <div>
            <label htmlFor="cert-exp" className="block text-xs font-medium text-ink-muted mb-1">
              Berlaku hingga
            </label>
            <input
              id="cert-exp"
              type="date"
              value={validUntil}
              onChange={(e) => setValidUntil(e.target.value)}
              className="w-full border border-rule rounded-[5px] px-2.5 py-2 text-xs bg-hull text-ink"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 bg-ink text-white text-xs font-medium px-4 py-2 rounded-[5px] hover:bg-ink-soft active:translate-y-px transition"
          >
            <Plus className="w-3.5 h-3.5" />
            Ajukan verifikasi
          </button>
        </form>
      )}

      {/* Registry Table */}
      <div className="bg-hull border border-rule rounded-[6px] overflow-x-auto">
        <table className="w-full text-xs text-left border-collapse">
          <thead>
            <tr className="bg-paper border-b border-rule text-[11px] font-medium text-ink-muted">
              <th className="py-3 px-4">Pemegang sertifikat</th>
              <th className="py-3 px-4">Jenis &amp; nomor registrasi</th>
              <th className="py-3 px-4">Masa berlaku</th>
              <th className="py-3 px-4 text-center">Status</th>
              {canVerify && <th className="py-3 px-4 text-right">Pengesahan</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-rule">
            {certs.map((c) => (
              <tr key={c.id} className="hover:bg-paper/60 transition-colors">
                <td className="py-3.5 px-4">
                  <div className="font-semibold text-ink">{c.graduate_name}</div>
                  <div className="text-[11px] text-ink-muted">
                    {c.school_name}, {c.city}
                  </div>
                </td>
                <td className="py-3.5 px-4">
                  <div className="font-medium text-ink">{c.cert_type}</div>
                  <div className="font-mono text-[11px] text-ink-muted">{c.cert_number}</div>
                </td>
                <td className="py-3.5 px-4 tabular-nums">
                  <div className="font-medium text-ink">s.d. {c.valid_until}</div>
                  <div className="text-[11px] text-ink-muted">Terbit {c.issued_date}</div>
                </td>
                <td className="py-3.5 px-4 text-center">
                  <span
                    className={`inline-block px-2.5 py-0.5 rounded-[4px] text-[11px] font-medium ${
                      c.status === "VERIFIED"
                        ? "bg-harbor-tint text-harbor"
                        : c.status === "PENDING"
                        ? "bg-signal-tint text-signal"
                        : "bg-paper text-ink-muted"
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
                          className="inline-flex items-center gap-1 bg-harbor text-white px-2.5 py-1.5 rounded-[4px] font-medium hover:bg-[#0B5557] active:translate-y-px transition"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Sahkan
                        </button>
                      )}
                      {c.status !== "REJECTED" && (
                        <button
                          type="button"
                          onClick={() => verifyCert(c.id, "REJECTED")}
                          className="inline-flex items-center gap-1 bg-hull border border-rule text-signal px-2.5 py-1.5 rounded-[4px] font-medium hover:border-signal active:translate-y-px transition"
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
