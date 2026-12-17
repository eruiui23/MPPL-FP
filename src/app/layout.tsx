import type { Metadata } from "next";
import "./globals.css";
import { AppProvider } from "@/components/AppContext";
import { AppShell } from "@/components/AppShell";

export const metadata: Metadata = {
  title: "MaritimTerampil — Ekosistem Tenaga Kerja Industri Maritim",
  description:
    "Platform kompetensi SKKNI/BKI, Demand Pool Anonim (k-anonymity), Safety Gate K3/BKI, dan Tracer Study Terverifikasi (Surabaya, Gresik, Batam).",
  manifest: "/manifest.json",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body>
        <AppProvider>
          <AppShell>{children}</AppShell>
        </AppProvider>
      </body>
    </html>
  );
}
