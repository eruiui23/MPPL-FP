#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const dataDir = path.join(process.cwd(), "data");
const targets = [
  "maritimterampil.db",
  "maritimterampil.db-wal",
  "maritimterampil.db-shm",
];

let removed = 0;
for (const file of targets) {
  const fullPath = path.join(dataDir, file);
  if (fs.existsSync(fullPath)) {
    fs.rmSync(fullPath, { force: true });
    removed++;
  }
}

if (removed > 0) {
  console.log(`Berhasil menghapus ${removed} berkas SQLite di ${dataDir}.`);
} else {
  console.log("Basis data sudah dalam kondisi bersih.");
}
console.log(
  "Data awal (Surabaya, Gresik, Batam) akan dibuat otomatis saat aplikasi dijalankan (npm run start / npm run dev)."
);
console.log(
  "Catatan: jika server Next.js sedang berjalan, hentikan lalu jalankan ulang server agar koneksi SQLite memuat data baru."
);
