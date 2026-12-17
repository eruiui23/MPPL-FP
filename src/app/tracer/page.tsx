"use client";

import { useEffect, useState, useCallback } from "react";
import { CheckCircle2, ClipboardCheck, Send, WifiOff } from "lucide-react";
import { useApp } from "@/components/AppContext";

interface TracerItem {
  id: number;
  graduate_name: string;
  nim_nisn: string;
  school_name: string;
  city: string;
  period_months: number;
  work_status: string;
  is_field_matched: number;
  wait_time_months: number;
  employer_name_text: string;
  business_nib: string;
  verification_status: string;
  submitted_at: string;
}

export default function TracerPage() {
  const { user, refreshTick, isOffline, enqueueOffline, offlineQueue, showToast, triggerRefresh } = useApp();
  const [responses, setResponses] = useState<TracerItem[]>([]);
  const [employers, setEmployers] = useState<Array<{ id: number; name: string; city: string }>>([]);

  // Lightweight 5-question Tracer Form (<=3 minutes, offline-capable!)
  const [period, setPeriod] = useState(6);
  const [workStatus, setWorkStatus] = useState("BEKERJA");
  const [fieldMatched, setFieldMatched] = useState(true);
  const [waitMonths, setWaitMonths] = useState(2.5);
  const [employerId, setEmployerId] = useState<string>("6");
  const [businessNib, setBusinessNib] = useState("");
  const [tracerToken, setTracerToken] = useState("TR-SBY-001");

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/tracer", { cache: "no-store" });
      if (res.ok) {
        const d = await res.json();
        setResponses(d.responses || []);
        setEmployers(d.employers || []);
      }
    } catch {}
  }, []);

  useEffect(() => {
    load();
  }, [load, refreshTick]);

  const submitTracer = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      tracer_token: tracerToken,
      period_months: period,
      work_status: workStatus,
      is_field_matched: fieldMatched,
      wait_time_months: waitMonths,
      employer_institution_id: workStatus === "BEKERJA" ? Number(employerId) : null,
      business_nib: workStatus === "WIRAUSAHA" ? businessNib : "",
    };

    // US-07 PWA Offline Sync Queue!
    if (isOffline) {
      enqueueOffline({
        label: `Tracer Study (${period} bln — ${workStatus})`,
        endpoint: "/api/tracer",
        method: "POST",
        payload,
      });
      return;
    }

    const res = await fetch("/api/tracer", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const d = await res.json();
    if (res.ok) {
      showToast("Tracer study berhasil dikirim! Menunggu Konfirmasi 1-Klik HRD mitra.");
      triggerRefresh();
    } else {
      showToast(d.error || "Gagal menyimpan tracer study.");
    }
  };

  const verifyOneClick = async (id: number) => {
    const res = await fetch("/api/tracer", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    if (res.ok) {
      showToast(
        user?.role === "SEKOLAH"
          ? "Audit sampel 10% selesai (AUDITED_SCHOOL). Metrik MOV terbarui!"
          : "Konfirmasi 1-Klik HRD berhasil (VERIFIED_HRD)! Metrik MOV di Dashboard langsung terbarui."
      );
      triggerRefresh();
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-navy flex items-center gap-2">
          <ClipboardCheck className="w-5 h-5 text-tealmar" />
          Tracer Study Multi-Kanal (3–24 Bln) &amp; Verifikasi 1-Klik HRD (FR-07, FR-08)
        </h1>
        <p className="text-xs text-slate-500">
          Kuesioner mikro ≤ 5 pertanyaan (selesai ≤ 3 menit), mendukung <strong>Antrean Offline PWA</strong> saat sinyal
          putus, dan konfirmasi objektif 1-klik oleh HRD pemberi kerja.
        </p>
      </div>

      {/* Offline Status Banner */}
      {isOffline && (
        <div className="bg-amber-50 border-l-4 border-amber-500 rounded-r-xl p-4 flex items-center gap-3 text-xs text-amber-950">
          <WifiOff className="w-5 h-5 text-amber-600 shrink-0" />
          <div>
            <strong>Mode Offline Aktif (Simulasi Area Lemah Sinyal):</strong> Anda tetap dapat mengisi &amp; mengirim
            formulir tracer di bawah ini. Data akan disimpan aman di <code>localStorage</code> dan otomatis disinkronkan
            ke SQLite saat koneksi kembali online!
          </div>
        </div>
      )}

      {/* Offline Queue Viewer */}
      {offlineQueue.length > 0 && (
        <div className="bg-amber-100/70 border border-amber-300 rounded-xl p-3 text-xs space-y-1">
          <div className="font-bold text-amber-950">
            Antrean Sinkronisasi Lokal ({offlineQueue.length} item menunggu online):
          </div>
          {offlineQueue.map((q) => (
            <div key={q.id} className="text-amber-900">
              • {q.label} — tersimpan lokal pukul {q.createdAt.slice(11, 19)}
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Lightweight 5-Question Tracer Form */}
        <section className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3">
          <h2 className="text-sm font-bold text-navy">Formulir Tracer Mikro (≤ 3 Menit / Siap Link WA)</h2>
          <form onSubmit={submitTracer} className="space-y-3 text-xs">
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Token Unik Alumni (Tautan WhatsApp)</label>
              <input
                type="text"
                value={tracerToken}
                onChange={(e) => setTracerToken(e.target.value)}
                className="w-full font-mono border border-slate-300 rounded-lg px-2.5 py-2"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block font-semibold text-slate-600 mb-1">1. Periode Tracer</label>
                <select
                  value={period}
                  onChange={(e) => setPeriod(Number(e.target.value))}
                  className="w-full border border-slate-300 rounded-lg px-2.5 py-2"
                >
                  <option value={3}>3 Bulan</option>
                  <option value={6}>6 Bulan</option>
                  <option value={12}>12 Bulan</option>
                  <option value={24}>24 Bulan</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">2. Status Saat Ini</label>
                <select
                  value={workStatus}
                  onChange={(e) => setWorkStatus(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-2.5 py-2"
                >
                  <option value="BEKERJA">BEKERJA</option>
                  <option value="WIRAUSAHA">WIRAUSAHA</option>
                  <option value="BELUM_BEKERJA">BELUM BEKERJA</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-600 mb-1">3. Lama Tunggu Memperoleh Kerja (Bulan)</label>
              <input
                type="number"
                step="0.5"
                min="0"
                max="24"
                value={waitMonths}
                onChange={(e) => setWaitMonths(Number(e.target.value))}
                className="w-full border border-slate-300 rounded-lg px-2.5 py-2"
              />
            </div>

            {workStatus === "BEKERJA" && (
              <div>
                <label className="block font-semibold text-slate-600 mb-1">4. Perusahaan Pemberi Kerja (Mitra)</label>
                <select
                  value={employerId}
                  onChange={(e) => setEmployerId(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-2.5 py-2"
                >
                  {employers.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.name} ({emp.city})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {workStatus === "WIRAUSAHA" && (
              <div>
                <label className="block font-semibold text-slate-600 mb-1">4. Nomor NIB Usaha Mandiri</label>
                <input
                  type="text"
                  placeholder="NIB-UMKM-..."
                  value={businessNib}
                  onChange={(e) => setBusinessNib(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-2.5 py-2"
                />
              </div>
            )}

            <label className="flex items-center gap-2 font-semibold text-navy cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={fieldMatched}
                onChange={(e) => setFieldMatched(e.target.checked)}
              />
              5. Pekerjaan sesuai bidang kompetensi maritim saya
            </label>

            <button
              type="submit"
              className={`w-full inline-flex items-center justify-center gap-1.5 font-bold py-2.5 rounded-lg transition ${
                isOffline
                  ? "bg-amber-500 text-slate-950 hover:bg-amber-600"
                  : "bg-navy text-white hover:bg-navy-light"
              }`}
            >
              {isOffline ? <WifiOff className="w-4 h-4" /> : <Send className="w-4 h-4" />}
              {isOffline ? "Simpan ke Antrean Offline Lokal" : "Kirim Tracer Study"}
            </button>
          </form>
        </section>

        {/* Right: Tracer Responses & 1-Click HRD Verification */}
        <section className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-navy">
                Daftar Respons Tracer &amp; Verifikasi Dua Sisi ({responses.length})
              </h2>
              <p className="text-xs text-slate-500">
                HRD mitra (<strong>GALANGAN/PELABUHAN</strong>) mengonfirmasi cukup dengan <strong>1 klik</strong>;
                Admin <strong>SEKOLAH</strong> dapat melakukan audit sampel 10%.
              </p>
            </div>
          </div>

          <div className="space-y-2.5">
            {responses.map((r) => (
              <div
                key={r.id}
                className="border border-slate-200 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3 hover:bg-slate-50"
              >
                <div className="space-y-1 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-navy">{r.graduate_name}</span>
                    <span className="text-[10px] font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded">
                      Periode {r.period_months} bln
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        r.verification_status === "VERIFIED_HRD"
                          ? "bg-emerald-100 text-emerald-800"
                          : r.verification_status === "AUDITED_SCHOOL"
                          ? "bg-sky-100 text-sky-800"
                          : "bg-amber-100 text-amber-900"
                      }`}
                    >
                      {r.verification_status}
                    </span>
                  </div>
                  <div className="text-slate-600">
                    Status: <strong>{r.work_status}</strong> •{" "}
                    {r.is_field_matched ? "Sesuai Bidang" : "Belum Sesuai"} • Tunggu:{" "}
                    <strong>{r.wait_time_months} bln</strong>
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {r.employer_name_text || "Belum bekerja"} {r.business_nib ? `• ${r.business_nib}` : ""} • Asal:{" "}
                    {r.school_name}
                  </div>
                </div>

                {r.verification_status === "SELF_REPORTED" &&
                  user &&
                  ["GALANGAN", "PELABUHAN", "SEKOLAH", "ADMIN"].includes(user.role) && (
                    <button
                      type="button"
                      onClick={() => verifyOneClick(r.id)}
                      className="inline-flex items-center gap-1.5 bg-emerald-600 text-white text-xs font-bold px-3.5 py-2 rounded-lg hover:bg-emerald-700 transition shrink-0"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      {user.role === "SEKOLAH" ? "Audit Sampel 10%" : "Konfirmasi 1-Klik HRD"}
                    </button>
                  )}
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
