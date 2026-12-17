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
      showToast("Klaim sertifikat dikirim (status PENDING). Menunggu verifikasi resmi LSP/BKI.");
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
          ? "Sertifikat TERVERIFIKASI oleh LSP/BKI! Safety Gate K3/BKI otomatis terbuka bagi lulusan."
          : "Sertifikat DITOLAK oleh LSP/BKI dan tercatat di Audit Log."
      );
      triggerRefresh();
    } else {
      showToast(d.error || "Gagal memverifikasi.");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-navy flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-tealmar" />
          Portal Verifikasi Sertifikasi BNSP/LSP &amp; K3/BKI (FR-05 / US-05)
        </h1>
        <p className="text-xs text-slate-500">
          Menjaga otoritas verifikasi tunggal (<em>Single Authority Verification</em>): hanya peran{" "}
          <strong>LSP_BKI</strong> yang dapat mengesahkan nomor &amp; masa berlaku sertifikat keselamatan.
        </p>
      </div>

      {/* Authority Notice */}
      <div
        className={`rounded-r-xl border-l-4 p-4 text-xs ${
          canVerify
            ? "bg-emerald-50 border-emerald-600 text-emerald-950"
            : "bg-slate-100 border-navy text-slate-700"
        }`}
      >
        {canVerify ? (
          <div>
            <strong>Mode Otoritas LSP/BKI Aktif:</strong> Anda dapat memverifikasi atau menolak antrean sertifikat
            <code> PENDING</code>. Verifikasi sertifikat Budi Santoso akan langsung membuka <strong>Safety Gate K3/BKI</strong> di
            halaman Lowongan!
          </div>
        ) : (
          <div>
            <strong>Akses Read-Only Verifikasi (Peran: {user?.role}):</strong> Untuk menguji tombol verifikasi resmi
            sertifikat, beralihlah ke peran <strong>[LSP_BKI] Ir. Dedi Pratama</strong> pada pemilih peran di bar atas.
          </div>
        )}
      </div>

      {/* Graduate Claim Form */}
      {user?.role === "LULUSAN" && (
        <form
          onSubmit={submitCert}
          className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
        >
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">Jenis Sertifikat</label>
            <select
              value={certType}
              onChange={(e) => setCertType(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-2.5 py-2 text-xs"
            >
              <option value="K3_MARITIM">K3_MARITIM</option>
              <option value="BKI">BKI</option>
              <option value="BNSP">BNSP</option>
              <option value="BST">BST</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">Nomor Registrasi</label>
            <input
              type="text"
              required
              value={certNumber}
              onChange={(e) => setCertNumber(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-2.5 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">Berlaku Sampai</label>
            <input
              type="date"
              value={validUntil}
              onChange={(e) => setValidUntil(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-2.5 py-2 text-xs"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 bg-navy text-white text-xs font-bold px-4 py-2 rounded-lg hover:bg-navy-light transition"
          >
            <Plus className="w-3.5 h-3.5" />
            Ajukan Klaim
          </button>
        </form>
      )}

      {/* Certifications Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
        <table className="w-full text-xs text-left border-collapse">
          <thead>
            <tr className="bg-navy text-white">
              <th className="p-3">Lulusan &amp; Sekolah</th>
              <th className="p-3">Jenis &amp; Nomor Sertifikat</th>
              <th className="p-3">Masa Berlaku</th>
              <th className="p-3 text-center">Status</th>
              <th className="p-3 text-center">Aksi LSP/BKI</th>
            </tr>
          </thead>
          <tbody>
            {certs.map((c) => (
              <tr key={c.id} className="border-b border-slate-200 hover:bg-slate-50">
                <td className="p-3">
                  <div className="font-bold text-navy">{c.graduate_name}</div>
                  <div className="text-[11px] text-slate-500">
                    {c.school_name} • {c.city}
                  </div>
                </td>
                <td className="p-3">
                  <span className="font-bold text-tealmar">{c.cert_type}</span>
                  <div className="font-mono text-[11px] text-slate-600">{c.cert_number}</div>
                </td>
                <td className="p-3">
                  <div className="font-semibold text-slate-700">s.d. {c.valid_until}</div>
                  <div className="text-[11px] text-slate-400">Terbit: {c.issued_date}</div>
                </td>
                <td className="p-3 text-center">
                  <span
                    className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                      c.status === "VERIFIED"
                        ? "bg-emerald-100 text-emerald-800"
                        : c.status === "PENDING"
                        ? "bg-amber-100 text-amber-900"
                        : "bg-rose-100 text-rose-800"
                    }`}
                  >
                    {c.status}
                  </span>
                </td>
                <td className="p-3 text-center">
                  {canVerify ? (
                    <div className="inline-flex items-center gap-1.5">
                      {c.status !== "VERIFIED" && (
                        <button
                          type="button"
                          onClick={() => verifyCert(c.id, "VERIFIED")}
                          className="inline-flex items-center gap-1 bg-emerald-600 text-white px-2.5 py-1 rounded font-bold hover:bg-emerald-700"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Verifikasi
                        </button>
                      )}
                      {c.status !== "REJECTED" && (
                        <button
                          type="button"
                          onClick={() => verifyCert(c.id, "REJECTED")}
                          className="inline-flex items-center gap-1 bg-rose-600 text-white px-2.5 py-1 rounded font-bold hover:bg-rose-700"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          Tolak
                        </button>
                      )}
                    </div>
                  ) : (
                    <span className="text-[11px] text-slate-400 italic">Khusus LSP/BKI</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
