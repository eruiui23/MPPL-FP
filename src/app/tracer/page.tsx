"use client";

import { useEffect, useState, useCallback } from "react";
import { CheckCircle2, Send, WifiOff } from "lucide-react";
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
  const [schoolGraduates, setSchoolGraduates] = useState<
    Array<{ id: number; tracer_token: string; full_name: string; nim_nisn: string }>
  >([]);
  const [ownToken, setOwnToken] = useState("");

  const [period, setPeriod] = useState(6);
  const [workStatus, setWorkStatus] = useState("BEKERJA");
  const [fieldMatched, setFieldMatched] = useState(true);
  const [waitMonths, setWaitMonths] = useState(2.5);
  const [employerId, setEmployerId] = useState<string>("6");
  const [businessNib, setBusinessNib] = useState("");
  const [tracerToken, setTracerToken] = useState("");

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/tracer", { cache: "no-store" });
      if (res.ok) {
        const d = await res.json();
        setResponses(d.responses || []);
        setEmployers(d.employers || []);
        setSchoolGraduates(d.schoolGraduates || []);
        setOwnToken(d.ownToken || "");
        if (d.schoolGraduates?.length && !tracerToken) {
          setTracerToken(d.schoolGraduates[0].tracer_token);
        }
      }
    } catch {}
  }, [tracerToken]);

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

    if (isOffline) {
      enqueueOffline({
        label: `Survei Tracer ${period} bln (${workStatus})`,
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
      showToast("Laporan tracer study terkirim dan menunggu konfirmasi pemberi kerja.");
      triggerRefresh();
    } else {
      showToast(d.error || "Gagal menyimpan laporan tracer.");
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
          ? "Audit sampel sekolah selesai dicatat."
          : "Status kerja alumni berhasil dikonfirmasi."
      );
      triggerRefresh();
    }
  };

  const canFillTracer = Boolean(user && ["LULUSAN", "SEKOLAH"].includes(user.role));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900">Tracer Study Alumni (3–24 Bulan)</h1>
        <p className="text-xs text-slate-500 mt-1">
          {user?.role === "GALANGAN" || user?.role === "PELABUHAN"
            ? "Verifikasi satu klik untuk laporan alumni yang mencantumkan perusahaan Anda sebagai tempat bekerja."
            : user?.role === "SEKOLAH"
            ? "Pemantauan respons alumni sekolah Anda, audit sampel 10%, serta bantu input survei bagi alumni sekolah Anda."
            : "Pelaporan status kerja singkat bagi lulusan (tetap dapat diisi saat offline) beserta konfirmasi satu klik dari HRD mitra."}
        </p>
      </div>

      {isOffline && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-center gap-3 text-xs text-amber-900">
          <WifiOff className="w-4 h-4 text-amber-600 shrink-0" />
          <div>
            <strong>Perangkat sedang offline.</strong> Formulir tetap dapat dikirim; data disimpan sementara di perangkat
            dan akan terkirim otomatis ketika koneksi kembali tersedia.
          </div>
        </div>
      )}

      {offlineQueue.length > 0 && (
        <div className="bg-white border border-amber-300 rounded-xl p-3.5 text-xs space-y-1 shadow-card">
          <div className="font-semibold text-amber-900">
            Menunggu sinkronisasi ({offlineQueue.length} laporan tersimpan di perangkat)
          </div>
          {offlineQueue.map((q) => (
            <div key={q.id} className="text-slate-600">
              • {q.label} (disimpan {q.createdAt.slice(11, 19)})
            </div>
          ))}
        </div>
      )}

      <div className={`grid grid-cols-1 ${canFillTracer ? "lg:grid-cols-3" : ""} gap-6`}>
        {/* Left: Compact Tracer Form (Hanya untuk LULUSAN & SEKOLAH) */}
        {canFillTracer && (
          <section className="bg-white rounded-xl border border-slate-200/90 p-5 shadow-card space-y-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                {user?.role === "SEKOLAH" ? "Bantu Input Survei Alumni" : "Isi Survei Singkat"}
              </h2>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {user?.role === "SEKOLAH"
                  ? "Khusus kode tautan alumni dari sekolah Anda (mis. TR-SBY-001, TR-SBY-006, TR-SBY-011)."
                  : "Estimasi waktu pengisian di bawah 3 menit."}
              </p>
            </div>
            <form onSubmit={submitTracer} className="space-y-3 text-xs">
              {user?.role === "LULUSAN" ? (
                <div className="bg-slate-50 border border-slate-200/80 rounded-lg px-3 py-2 flex items-center justify-between">
                  <span className="text-slate-500">Kode Tautan Anda</span>
                  <span className="font-mono font-semibold text-navy">{ownToken || "—"}</span>
                </div>
              ) : (
                <div>
                  <label className="block font-medium text-slate-500 mb-1">Pilih Alumni Sekolah Anda</label>
                  <select
                    value={tracerToken}
                    onChange={(e) => setTracerToken(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-2.5 py-2 bg-white focus:outline-none focus:border-navy"
                  >
                    {schoolGraduates.map((sg) => (
                      <option key={sg.id} value={sg.tracer_token}>
                        {sg.full_name} ({sg.tracer_token})
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-medium text-slate-500 mb-1">Periode</label>
                  <select
                    value={period}
                    onChange={(e) => setPeriod(Number(e.target.value))}
                    className="w-full border border-slate-300 rounded-lg px-2.5 py-2 bg-white focus:outline-none focus:border-navy"
                  >
                    <option value={3}>3 Bulan</option>
                    <option value={6}>6 Bulan</option>
                    <option value={12}>12 Bulan</option>
                    <option value={24}>24 Bulan</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-500 mb-1">Status</label>
                  <select
                    value={workStatus}
                    onChange={(e) => setWorkStatus(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-2.5 py-2 bg-white focus:outline-none focus:border-navy"
                  >
                    <option value="BEKERJA">Bekerja</option>
                    <option value="WIRAUSAHA">Wirausaha</option>
                    <option value="BELUM_BEKERJA">Belum Bekerja</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-medium text-slate-500 mb-1">Lama Tunggu Kerja (Bulan)</label>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  max="24"
                  value={waitMonths}
                  onChange={(e) => setWaitMonths(Number(e.target.value))}
                  className="w-full border border-slate-300 rounded-lg px-2.5 py-2 focus:outline-none focus:border-navy"
                />
              </div>

              {workStatus === "BEKERJA" && (
                <div>
                  <label className="block font-medium text-slate-500 mb-1">Perusahaan Tempat Bekerja</label>
                  <select
                    value={employerId}
                    onChange={(e) => setEmployerId(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-2.5 py-2 bg-white focus:outline-none focus:border-navy"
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
                  <label className="block font-medium text-slate-500 mb-1">Nomor NIB Usaha</label>
                  <input
                    type="text"
                    placeholder="NIB-UMKM-..."
                    value={businessNib}
                    onChange={(e) => setBusinessNib(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-2.5 py-2 focus:outline-none focus:border-navy"
                  />
                </div>
              )}

              <label className="flex items-center gap-2 font-medium text-slate-700 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={fieldMatched}
                  onChange={(e) => setFieldMatched(e.target.checked)}
                />
                Pekerjaan sesuai kompetensi jurusan maritim
              </label>

              <button
                type="submit"
                className={`w-full inline-flex items-center justify-center gap-1.5 font-semibold py-2.5 rounded-lg transition ${
                  isOffline
                    ? "bg-amber-600 text-white hover:bg-amber-700"
                    : "bg-navy text-white hover:bg-navy-light"
                }`}
              >
                {isOffline ? <WifiOff className="w-4 h-4" /> : <Send className="w-4 h-4" />}
                {isOffline ? "Simpan Sementara (Offline)" : "Kirim Laporan"}
              </button>
            </form>
          </section>
        )}

        {/* Right: Responses List & 1-Click Verification */}
        <section
          className={`${canFillTracer ? "lg:col-span-2" : ""} bg-white rounded-xl border border-slate-200/90 shadow-card overflow-hidden`}
        >
          <div className="px-5 py-4 border-b border-slate-200/80 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Laporan Masuk &amp; Konfirmasi ({responses.length})
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Konfirmasi pemberi kerja memperbarui indikator kinerja wilayah secara langsung.
              </p>
            </div>
          </div>

          <div className="divide-y divide-slate-100">
            {responses.map((r) => (
              <div
                key={r.id}
                className="px-5 py-4 flex flex-wrap items-center justify-between gap-3 hover:bg-slate-50/70"
              >
                <div className="space-y-1 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-slate-900">{r.graduate_name}</span>
                    <span className="text-[11px] text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                      {r.period_months} bln
                    </span>
                    <span
                      className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${
                        r.verification_status === "VERIFIED_HRD"
                          ? "bg-emerald-50 text-emerald-700"
                          : r.verification_status === "AUDITED_SCHOOL"
                          ? "bg-sky-50 text-sky-700"
                          : "bg-amber-50 text-amber-800"
                      }`}
                    >
                      {r.verification_status === "VERIFIED_HRD"
                        ? "Terkonfirmasi HRD"
                        : r.verification_status === "AUDITED_SCHOOL"
                        ? "Teraudit Sekolah"
                        : "Menunggu Konfirmasi"}
                    </span>
                  </div>
                  <div className="text-slate-600 tabular-nums">
                    {r.work_status.replace("_", " ")} · {r.is_field_matched ? "Sesuai bidang" : "Lintas bidang"} ·
                    Masa tunggu {r.wait_time_months} bln
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {r.employer_name_text || "—"} {r.business_nib ? `· ${r.business_nib}` : ""} · {r.school_name}
                  </div>
                </div>

                {r.verification_status === "SELF_REPORTED" &&
                  user &&
                  ["GALANGAN", "PELABUHAN", "SEKOLAH"].includes(user.role) && (
                    <button
                      type="button"
                      onClick={() => verifyOneClick(r.id)}
                      className="inline-flex items-center gap-1.5 bg-tealmar text-white text-xs font-semibold px-3.5 py-2 rounded-lg hover:bg-teal-800 transition shrink-0"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {user.role === "SEKOLAH" ? "Audit Sampel" : "Konfirmasi 1-Klik"}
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
