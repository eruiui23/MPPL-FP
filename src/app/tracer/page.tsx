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
    if (typeof window !== "undefined") {
      const urlToken = new URLSearchParams(window.location.search).get("token");
      if (urlToken) setTracerToken(urlToken.trim());
    }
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

    if (isOffline) {
      enqueueOffline({
        label: `Survei tracer ${period} bln (${workStatus.toLowerCase()})`,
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
          ? "Audit sampel sekolah dicatat."
          : "Status kerja alumni dikonfirmasi."
      );
      triggerRefresh();
    }
  };

  const canFillTracer = Boolean(user && ["LULUSAN", "SEKOLAH"].includes(user.role));

  return (
    <div className="space-y-7 hero-enter">
      <div className="space-y-1 border-b border-rule pb-5">
        <h1 className="text-2xl font-semibold tracking-tight text-ink">Tracer study alumni (3 sampai 24 bulan)</h1>
        <p className="text-[13px] text-ink-muted max-w-[68ch]">
          {user?.role === "GALANGAN" || user?.role === "PELABUHAN"
            ? "Konfirmasi satu klik untuk klaim status kerja alumni yang mencantumkan perusahaan Anda."
            : user?.role === "SEKOLAH"
            ? "Pantau respons alumni sekolah Anda, lakukan audit sampel 10%, atau bantu catat survei alumni."
            : "Survei singkat di bawah 3 menit yang tetap dapat dikirim saat perangkat offline dan diverifikasi satu klik oleh HRD mitra."}
        </p>
      </div>

      {isOffline && (
        <div className="bg-signal-tint border border-signal/35 rounded-[6px] p-4 flex items-center gap-3 text-xs text-ink">
          <WifiOff className="w-4 h-4 text-signal shrink-0" />
          <span>
            <strong className="text-signal">Perangkat offline.</strong> Survei tetap dapat dikirim dan disimpan pada antrean lokal hingga koneksi kembali tersedia.
          </span>
        </div>
      )}

      {offlineQueue.length > 0 && (
        <div className="bg-hull border border-signal/40 rounded-[6px] p-4 text-xs space-y-1">
          <div className="font-semibold text-signal">
            Antrean lokal menunggu sinkronisasi ({offlineQueue.length})
          </div>
          {offlineQueue.map((q) => (
            <div key={q.id} className="text-ink-soft">
              {q.label}, disimpan pukul {q.createdAt.slice(11, 19)}
            </div>
          ))}
        </div>
      )}

      <div className={`grid grid-cols-1 ${canFillTracer ? "lg:grid-cols-12" : ""} gap-6`}>
        {canFillTracer && (
          <section className="lg:col-span-4 bg-hull border border-rule rounded-[6px] p-5 space-y-4 h-fit">
            <div>
              <h2 className="text-sm font-semibold text-ink">
                {user?.role === "SEKOLAH" ? "Bantu catat survei alumni" : "Isi survei singkat"}
              </h2>
              <p className="text-xs text-ink-muted mt-0.5">
                {user?.role === "SEKOLAH"
                  ? "Khusus alumni terdaftar pada sekolah Anda."
                  : "Lima pertanyaan ringkas, kurang dari 3 menit."}
              </p>
            </div>
            <form onSubmit={submitTracer} className="space-y-3 text-xs">
              {user?.role === "LULUSAN" ? (
                <div className="bg-paper border border-rule rounded-[5px] px-3 py-2 flex items-center justify-between">
                  <span className="text-ink-muted">Kode tautan Anda</span>
                  <span className="font-mono font-semibold text-ink">{ownToken || "—"}</span>
                </div>
              ) : (
                <div>
                  <label htmlFor="tr-grad" className="block font-medium text-ink-muted mb-1">
                    Alumni sekolah Anda
                  </label>
                  <select
                    id="tr-grad"
                    value={tracerToken}
                    onChange={(e) => setTracerToken(e.target.value)}
                    className="w-full border border-rule rounded-[5px] px-2.5 py-2 bg-hull text-ink"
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
                  <label htmlFor="tr-per" className="block font-medium text-ink-muted mb-1">
                    Periode
                  </label>
                  <select
                    id="tr-per"
                    value={period}
                    onChange={(e) => setPeriod(Number(e.target.value))}
                    className="w-full border border-rule rounded-[5px] px-2.5 py-2 bg-hull text-ink"
                  >
                    <option value={3}>3 bulan</option>
                    <option value={6}>6 bulan</option>
                    <option value={12}>12 bulan</option>
                    <option value={24}>24 bulan</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="tr-st" className="block font-medium text-ink-muted mb-1">
                    Status
                  </label>
                  <select
                    id="tr-st"
                    value={workStatus}
                    onChange={(e) => setWorkStatus(e.target.value)}
                    className="w-full border border-rule rounded-[5px] px-2.5 py-2 bg-hull text-ink"
                  >
                    <option value="BEKERJA">Bekerja</option>
                    <option value="WIRAUSAHA">Wirausaha</option>
                    <option value="BELUM_BEKERJA">Belum bekerja</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="tr-wait" className="block font-medium text-ink-muted mb-1">
                  Lama tunggu memperoleh kerja (bulan)
                </label>
                <input
                  id="tr-wait"
                  type="number"
                  step="0.5"
                  min="0"
                  max="24"
                  value={waitMonths}
                  onChange={(e) => setWaitMonths(Number(e.target.value))}
                  className="w-full border border-rule rounded-[5px] px-2.5 py-2 bg-hull text-ink tabular-nums"
                />
              </div>

              {workStatus === "BEKERJA" && (
                <div>
                  <label htmlFor="tr-emp" className="block font-medium text-ink-muted mb-1">
                    Perusahaan pemberi kerja
                  </label>
                  <select
                    id="tr-emp"
                    value={employerId}
                    onChange={(e) => setEmployerId(e.target.value)}
                    className="w-full border border-rule rounded-[5px] px-2.5 py-2 bg-hull text-ink"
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
                  <label htmlFor="tr-nib" className="block font-medium text-ink-muted mb-1">
                    Nomor NIB usaha
                  </label>
                  <input
                    id="tr-nib"
                    type="text"
                    placeholder="NIB-UMKM-..."
                    value={businessNib}
                    onChange={(e) => setBusinessNib(e.target.value)}
                    className="w-full border border-rule rounded-[5px] px-2.5 py-2 bg-hull text-ink font-mono"
                  />
                </div>
              )}

              <label className="flex items-center gap-2 font-medium text-ink cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={fieldMatched}
                  onChange={(e) => setFieldMatched(e.target.checked)}
                />
                Bidang kerja sesuai kompetensi maritim
              </label>

              <button
                type="submit"
                className={`w-full inline-flex items-center justify-center gap-1.5 font-medium py-2.5 rounded-[5px] active:translate-y-px transition ${
                  isOffline
                    ? "bg-signal text-white hover:bg-[#A63D0D]"
                    : "bg-ink text-white hover:bg-ink-soft"
                }`}
              >
                {isOffline ? <WifiOff className="w-4 h-4" /> : <Send className="w-4 h-4" />}
                {isOffline ? "Simpan ke antrean offline" : "Kirim laporan tracer"}
              </button>
            </form>
          </section>
        )}

        {/* Right: Responses Ledger */}
        <section className={`${canFillTracer ? "lg:col-span-8" : ""} bg-hull border border-rule rounded-[6px] overflow-hidden`}>
          <div className="px-5 py-4 border-b border-rule">
            <h2 className="text-sm font-semibold text-ink">
              Daftar laporan &amp; verifikasi ({responses.length})
            </h2>
            <p className="text-xs text-ink-muted mt-0.5">
              Konfirmasi HRD atau audit sampel sekolah langsung memperbarui capaian indikator wilayah.
            </p>
          </div>

          <div className="divide-y divide-rule">
            {responses.map((r) => (
              <div
                key={r.id}
                className="px-5 py-4 flex flex-wrap items-center justify-between gap-3 hover:bg-paper/60 transition-colors"
              >
                <div className="space-y-1 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-ink text-[13px]">{r.graduate_name}</span>
                    <span className="text-[11px] text-ink-muted bg-paper border border-rule px-2 py-0.5 rounded-[4px]">
                      {r.period_months} bln
                    </span>
                    <span
                      className={`text-[11px] font-medium px-2 py-0.5 rounded-[4px] ${
                        r.verification_status === "VERIFIED_HRD"
                          ? "bg-harbor-tint text-harbor"
                          : r.verification_status === "AUDITED_SCHOOL"
                          ? "bg-paper border border-harbor/30 text-harbor"
                          : "bg-signal-tint text-signal"
                      }`}
                    >
                      {r.verification_status === "VERIFIED_HRD"
                        ? "Terkonfirmasi HRD"
                        : r.verification_status === "AUDITED_SCHOOL"
                        ? "Teraudit sekolah"
                        : "Menunggu konfirmasi"}
                    </span>
                  </div>
                  <div className="text-ink-soft tabular-nums">
                    {r.work_status.replace("_", " ").toLowerCase()}, {r.is_field_matched ? "sesuai bidang" : "lintas bidang"}, masa tunggu {r.wait_time_months} bln
                  </div>
                  <div className="text-[11px] text-ink-muted">
                    {r.employer_name_text || "Belum bekerja"}
                    {r.business_nib ? ` (${r.business_nib})` : ""} — {r.school_name}
                  </div>
                </div>

                {r.verification_status === "SELF_REPORTED" &&
                  user &&
                  ["GALANGAN", "PELABUHAN", "SEKOLAH"].includes(user.role) && (
                    <button
                      type="button"
                      onClick={() => verifyOneClick(r.id)}
                      className="inline-flex items-center gap-1.5 bg-harbor text-white text-xs font-medium px-3.5 py-2 rounded-[5px] hover:bg-[#0B5557] active:translate-y-px transition shrink-0"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {user.role === "SEKOLAH" ? "Catat audit sampel" : "Konfirmasi status"}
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
