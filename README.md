# MaritimTerampil

Platform web responsif dan PWA *offline-first* untuk ekosistem tenaga kerja industri maritim di koridor **Surabaya, Gresik, dan Batam** (menghubungkan SMK, kampus vokasi, galangan kapal, operator pelabuhan, LSP/BNSP & BKI, serta Dinas Tenaga Kerja).

---

## Fitur Utama

1. **Autentikasi & Kontrol Akses Berbasis Peran (`/login`, RBAC)**
   * Masuk menggunakan email dan kata sandi resmi per akun institusi/lulusan dengan sesi cookie `HttpOnly`.
   * Navigasi bilah samping, akses halaman, dan seluruh endpoint API dibatasi ketat sesuai peran aktif.
2. **Kompetensi Hibrida SKKNI & Impor CSV (`/kompetensi`)**
   * Pemetaan profil lulusan menggunakan unit standar **SKKNI Perkapalan/Pelabuhan** ditambah **tag keahlian lokal** galangan.
   * Kontrol keterbukaan profil pribadi (*consent*) sesuai **UU PDP No. 27/2022** khusus oleh lulusan pemilik profil.
   * Impor massal data lulusan melalui CSV bagi sekolah tanpa mengganti SIAKAD, lengkap dengan validasi per baris.
3. **Proyeksi Tenaga Kerja Anonim — *k-Anonymity ≥ 5* (`/demand-pool`)**
   * Input proyeksi kebutuhan tenaga kerja kuartalan tersimpan terisolasi pada partisi privat masing-masing galangan/pelabuhan.
   * *Privacy Engine* hanya menayangkan angka kebutuhan kolektif apabila sedikitnya **5 perusahaan berbeda** mengisi kompetensi terkait; di bawah ambang tersebut data otomatis ditahan (*privacy locked*).
4. **Analitik Kinerja (MOV) & *Safe Harbor* (`/dashboard`)**
   * Pemantauan *real-time* 5 indikator kinerja utama (*Measurable Organizational Value*) terhadap *baseline* dan target 6/12 bulan, dengan filter wilayah Surabaya, Gresik, dan Batam.
   * Grafik perbandingan pasokan lulusan dan kebutuhan industri tanpa pemeringkatan negatif antar-sekolah (**prinsip *Safe Harbor***).
5. **Lowongan Terverifikasi NIB, *Rule-Based Matching* & *Safety Gate* K3/BKI (`/lowongan`, `/sertifikasi`)**
   * Hanya perusahaan dengan legalitas NIB terverifikasi yang dapat menerbitkan lowongan (mencegah lowongan fiktif).
   * Skor kecocokan deterministik dan transparan (**SKKNI 50% + Tag Lokal 15% + K3/BKI 20% + Lokasi 15%**) beserta rincian *skill gap*.
   * **Safety Gate K3/BKI** memblokir lamaran pada posisi berisiko tinggi bila sertifikat keselamatan belum berstatus `VERIFIED` dan aktif.
   * **Single Authority Verification:** hanya asesor `LSP_BKI` yang berhak mengesahkan atau menolak sertifikat.
6. **Tracer Study *Offline-First* & Konfirmasi 1-Klik HRD (`/tracer`)**
   * Kuesioner mikro 3–24 bulan (≤ 5 pertanyaan, mendukung `?token=...`), tetap dapat dikirim saat perangkat *offline* melalui antrean lokal (`localStorage`) dan tersinkronisasi otomatis ke SQLite saat kembali daring.
   * Konfirmasi satu klik oleh HRD mitra (`VERIFIED_HRD`) dan audit sampel 10% oleh sekolah (`AUDITED_SCHOOL`).
7. **Ekspor Bukti Magang PP No. 45/2019 & Log Aktivitas Permanen (`/lowongan`, `/audit`)**
   * Ekspor CSV dan cetak PDF rekap jam magang tervalidasi sebagai dokumen pendukung klaim **Super Tax Deduction (PP No. 45/2019)**.
   * Pengesahan NIB/NPSN mitra oleh Sekretariat Konsorsium serta *audit trail* permanen (*append-only*).

---

## Arsitektur & Teknologi

* **Framework:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS
* **Tipografi:** Self-hosted `IBM Plex Sans` & `IBM Plex Mono` via `@fontsource` (berjalan 100% *offline*)
* **Basis Data:** SQLite lokal (`data/maritimterampil.db`) menggunakan modul bawaan Node.js `node:sqlite` (11 tabel relasional + partisi logis per tenant)
* **PWA:** `public/manifest.json`, Service Worker (`public/sw.js`), dan antrean sinkronisasi lokal
* **Keamanan:** Autentikasi cookie `HttpOnly`, RBAC ketat di lapisan UI dan API, isolasi tenant, *k-anonymity ≥ 5*, serta *immutable audit log*

---

## Prasyarat & Cara Menjalankan

### Prasyarat
* **Node.js v22.19+** (dibutuhkan untuk modul bawaan `node:sqlite`)
* **npm v10+**

### Instalasi & Menjalankan Lokal
```bash
# 1. Instal dependensi
npm install

# 2. Build produksi
npm run build

# 3. Jalankan server produksi (http://localhost:3000)
npm run start
```

Untuk mode pengembangan:
```bash
npm run dev
```

### Reset Data Basis Data (Via Terminal)
Untuk mengembalikan basis data SQLite ke data awal pilot Surabaya–Gresik–Batam (17 institusi, 12 lulusan, 8 standar kompetensi, 21 proyeksi tenaga kerja, 6 lowongan, dan data *tracer*):
```bash
# Hentikan server terlebih dahulu (Ctrl+C), lalu jalankan:
npm run reset-db

# Jalankan kembali server agar basis data otomatis terisi ulang:
npm run start
```

---

## Daftar Akun & Kredensial Login (RBAC)

Masuk melalui halaman **`/login`** menggunakan salah satu akun berikut (kata sandi seluruh akun bawaan: **`demo123`**):

| Peran | Nama & Institusi | Email | Kata Sandi | Fokus Hak Akses |
| :--- | :--- | :--- | :---: | :--- |
| `LULUSAN` | Budi Santoso (SMKN 3 Surabaya) | `budi.lulusan@maritim.id` | `demo123` | Kelola profil & *consent* UU PDP, ajukan klaim sertifikat, lamar lowongan (*Safety Gate*), isi *tracer* |
| `SEKOLAH` | Ibu Rina Kartika (Admin SMKN 3 Surabaya) | `rina.smk@maritim.id` | `demo123` | Impor CSV & kelola siswa sekolahnya, validasi jam magang, audit sampel 10% *tracer*, lihat analitik |
| `GALANGAN` | Pak Hendra Wijaya (HRD PT Galangan Nusantara) | `hendra.galangan@maritim.id` | `demo123` | Input proyeksi privat, terbitkan lowongan, tandai magang selesai, ekspor PP 45/2019, konfirmasi 1-klik HRD |
| `GALANGAN` *(Belum NIB)* | Pak Eko Santoso (CV Galangan Pesisir) | `eko.belumnib@maritim.id` | `demo123` | Uji penolakan penerbitan lowongan anti-fiktif (HTTP 403) sebelum NIB disahkan konsorsium |
| `PELABUHAN` | Pak Arman Hakim (Ops PT Pelabuhan Nusantara) | `arman.pelabuhan@maritim.id` | `demo123` | Proyeksi privat, lowongan jadwal *non-peak* wajib K3/BKI, ekspor PP 45/2019, konfirmasi 1-klik HRD |
| `LSP_BKI` | Ir. Dedi Pratama (Asesor LSP & BKI) | `dedi.lspbki@maritim.id` | `demo123` | Otoritas tunggal pengesahan/penolakan sertifikat K3/BKI/BNSP |
| `DISNAKER` | Dra. Ratna Dewi (Disnaker Koordinator) | `ratna.disnaker@maritim.id` | `demo123` | Analitik MOV & kesenjangan (*Safe Harbor*), agregat `k ≥ 5`, pantau log kepatuhan (diblokir dari PII) |
| `ADMIN` | Surya Mahendra (Sekretariat Konsorsium) | `admin@maritim.id` | `demo123` | Pengesahan legalitas NIB/NPSN mitra, pantau lintas lembaga, dan seluruh *audit trail* |

---

## Struktur Direktori

```text
.
├── data/                         # File database SQLite lokal (auto-generated)
├── public/
│   ├── manifest.json             # Manifest PWA
│   └── sw.js                     # Service Worker cache-first
├── scripts/
│   └── reset-db.mjs              # Skrip CLI reset basis data SQLite
└── src/
    ├── app/
    │   ├── login/                # Halaman masuk email & kata sandi (/login)
    │   ├── page.tsx              # Ikhtisar koridor (/)
    │   ├── dashboard/            # Analitik MOV & kesenjangan (/dashboard)
    │   ├── kompetensi/           # Profil kompetensi & impor CSV (/kompetensi)
    │   ├── demand-pool/          # Proyeksi privat & agregat k>=5 (/demand-pool)
    │   ├── lowongan/             # Lowongan, matching, Safety Gate & PP 45/2019 (/lowongan)
    │   ├── sertifikasi/          # Verifikasi sertifikat LSP/BKI (/sertifikasi)
    │   ├── tracer/               # Tracer study offline-capable & 1-klik HRD (/tracer)
    │   ├── audit/                # Verifikasi NIB & log aktivitas permanen (/audit)
    │   └── api/                  # REST API routes (Auth, RBAC, & tenant-isolated)
    ├── components/
    │   ├── AppContext.tsx        # State sesi login/logout, offline toggle, & Sync Queue
    │   └── AppShell.tsx          # Layout sidebar responsif, tombol Keluar, & RBAC guard
    └── lib/
        ├── auth.ts               # Autentikasi & pembacaan sesi cookie HttpOnly
        ├── db.ts                 # Skema 11 tabel SQLite & immutable audit logger
        ├── domain.ts             # Rule-based matching, Privacy Engine (k>=5), & kalkulator MOV
        └── seed.ts               # Auto-seed data pilot Surabaya, Gresik, dan Batam
```

---

## Daftar Endpoint API

| Endpoint | Metode | Fungsi |
| :--- | :--- | :--- |
| `/api/auth/login` | `POST` | Autentikasi email & kata sandi, menerbitkan cookie sesi `HttpOnly` |
| `/api/auth/logout` | `POST` | Menghapus sesi login dan mencatat `USER_LOGOUT` pada audit log |
| `/api/session` | `GET` | Mengambil profil pengguna aktif (HTTP 401 jika belum masuk) |
| `/api/analytics/dashboard` | `GET` | 5 indikator MOV, agregat *Supply vs Demand* (`k ≥ 5`), ringkasan 3 kota |
| `/api/graduates` | `GET`, `POST` | Daftar lulusan (terisolasi RBAC/UU PDP), tambah kompetensi, *consent*, impor CSV |
| `/api/demand-forecasts` | `GET`, `POST` | Proyeksi privat per perusahaan + pratinjau agregat anonim |
| `/api/vacancies` | `GET`, `POST` | Katalog lowongan + skor *matching* & publikasi wajib NIB terverifikasi |
| `/api/applications` | `GET`, `POST`, `PATCH` | Lamaran (*Safety Gate* K3/BKI), pembaruan jam magang, validasi sekolah |
| `/api/certifications` | `GET`, `POST`, `PATCH` | Pengajuan klaim sertifikat & pengesahan *Single Authority* oleh `LSP_BKI` |
| `/api/tracer` | `GET`, `POST`, `PATCH` | Input survei *tracer*, konfirmasi 1-klik HRD, dan audit sampel 10% sekolah |
| `/api/exports/super-tax-deduction` | `GET` | Unduh CSV / JSON rekap bukti magang pendukung PP No. 45/2019 |
| `/api/audit` | `GET`, `PATCH` | Daftar mitra, *audit trail* permanen, dan pengesahan NIB/NPSN oleh `ADMIN` |

---

## Penyusun
* **Kagendra Amadeo Reynara Pratista** (NRP `5053241015`)
* Proyek Studi Kasus Tematik MPPL — Varian N (**MaritimTerampil**)
