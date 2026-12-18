"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "@/components/AppContext";

export default function LoginPage() {
  const { user, loadingSession, login } = useApp();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!loadingSession && user) {
      router.replace("/");
    }
  }, [loadingSession, user, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const res = await login(email, password);
    setSubmitting(false);
    if (res.ok) {
      router.replace("/");
    } else {
      setError(res.error || "Email atau kata sandi tidak sesuai.");
    }
  };

  return (
    <div className="min-h-screen bg-paper flex flex-col justify-between px-5 py-10">
      <div className="max-w-sm w-full mx-auto my-auto space-y-6">
        {/* Brand Header */}
        <div className="flex items-center gap-3">
          <svg width="32" height="32" viewBox="0 0 28 28" fill="none" aria-hidden="true">
            <rect width="28" height="28" rx="4" fill="#0D1F2D" />
            <circle cx="14" cy="14" r="6.25" stroke="#FFFFFF" strokeWidth="1.75" />
            <line x1="5" y1="14" x2="23" y2="14" stroke="#C84B11" strokeWidth="2" />
          </svg>
          <div>
            <div className="text-base font-semibold tracking-tight text-ink leading-tight">
              MaritimTerampil
            </div>
            <div className="text-xs text-ink-muted">Koridor Surabaya, Gresik, dan Batam</div>
          </div>
        </div>

        {/* Login Card */}
        <div className="bg-hull border border-rule rounded-[6px] p-6 space-y-5">
          <div className="space-y-1">
            <h1 className="text-lg font-semibold tracking-tight text-ink">Masuk ke portal</h1>
            <p className="text-xs text-ink-muted leading-relaxed">
              Gunakan akun institusi atau lulusan yang terdaftar pada ekosistem MaritimTerampil.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="bg-signal-tint border border-signal/35 text-signal text-xs px-3 py-2.5 rounded-[5px]"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="login-email" className="block text-xs font-medium text-ink-soft mb-1.5">
                Alamat email
              </label>
              <input
                id="login-email"
                type="email"
                required
                autoComplete="email"
                placeholder="nama@maritim.id"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full border border-rule rounded-[5px] px-3 py-2 text-xs bg-hull text-ink placeholder:text-ink-muted/60"
              />
            </div>

            <div>
              <label htmlFor="login-password" className="block text-xs font-medium text-ink-soft mb-1.5">
                Kata sandi
              </label>
              <input
                id="login-password"
                type="password"
                required
                autoComplete="current-password"
                placeholder="Masukkan kata sandi"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full border border-rule rounded-[5px] px-3 py-2 text-xs bg-hull text-ink placeholder:text-ink-muted/60"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-ink text-white text-xs font-medium py-2.5 rounded-[5px] hover:bg-ink-soft active:translate-y-px disabled:opacity-60 transition"
            >
              {submitting ? "Memeriksa akun..." : "Masuk"}
            </button>
          </form>
        </div>

        <p className="text-[11px] text-ink-muted text-center">
          Dilindungi kontrol akses berbasis peran (RBAC) dan kepatuhan UU PDP No. 27/2022.
        </p>
      </div>

      <footer className="text-center text-[11px] text-ink-muted">
        Konsorsium MaritimTerampil — SKKNI Perkapalan, K3/BKI, dan PP No. 45/2019
      </footer>
    </div>
  );
}
