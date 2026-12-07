# Revo Otoshop — Fixes Changelog
<!-- ENTRI BARU DI BAWAH BARIS INI -->

### Fix #1 — BimmerWorld 120 Produk BMW: Crawl, Seed, & Integrasi Fitment
| | |
|---|---|
| **Tanggal** | 2026-12-08 |
| **File** | `seed_bmw_catalog.json`, `seed_bmw_seed.json`, `scripts/crawl_bimmerworld.py`, `scripts/build_seed.py`, `scripts/seed_bmw.ts`, `next.config.ts` |
| **Masalah** | 120 produk BMW dari BimmerWorld belum ada di live API. Harga USD, gambar, dan fitment chassis belum dikonversi. |
| **Akar** | Tidak ada pipeline seed data. Backend API `revo-otoshop.onrender.com` memerlukan kategori valid (`Brake System`, `Suspensi & Handling`, `Engine & Maintenance`) dan field `brand` tidak boleh kosong. |
| **Fix** | 1. Crawler Python (`crawl_bimmerworld.py`) ambil 120 produk dari 3 kategori BimmerWorld (Brakes, Suspension-Steering, Intake-Fuel). 2. Builder (`build_seed.py`) konversi USD→IDR @ 16,000, parse chassis code (E/F/G/U) → series/model sesuai `vehicle-data.ts`, map kategori ke nama valid backend. 3. Seeder (`seed_bmw.ts`) POST idempotent, default `brand: "BMW"` untuk item tanpa brand. 4. `next.config.ts` tambah `www.bimmerworld.com` ke `remotePatterns` untuk `next/image`. |
| **Verifikasi** | `GET /products?limit=200` → 120 produk dengan prefix SKU `BW-` ditemukan. Distribusi: Brake System 40, Suspensi & Handling 40, Engine & Maintenance 40. 83 produk punya fitments terstruktur, 37 universal. 1 item (`BW-0032`) butuh gambar manual (placeholder `MISSING_IMAGE://`). |
| **Pelajaran** | Backend memvalidasi nama kategori secara ketat — harus persis match nama di DB, bukan nama buatan. Field `brand` wajib non-null; semua nilai brand diterima (`BMW`, `BOSCH`, `HAWK`, dll). |
| **Log Keyword** | bimmerworld, seed, BMW, 120 produk, IDR, fitment, chassis, next/image remotePatterns |
| **Deploy** | ✅ LIVE 2026-12-08 — 120 produk aktif di `revo-otoshop.onrender.com` |
