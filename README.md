# Smart Store Management System

Sistem manajemen toko berbasis web yang mengintegrasikan inventaris, transaksi, keuangan, pelanggan, karyawan, dan analisis bisnis.

Repo ini berisi implementasi **Fase 1 — Foundation** dari PRD: autentikasi, manajemen peran (RBAC), serta manajemen produk, kategori, dan supplier. Modul lain (inventory core, POS, laporan, business intelligence) menyusul pada fase berikutnya.

## Tech Stack

| Layer     | Teknologi                                                        |
| --------- | ---------------------------------------------------------------- |
| Frontend  | React 19, TypeScript, Vite, Tailwind CSS v4, React Router, TanStack Query, Recharts |
| Backend   | PHP 8.2, Laravel 12, Laravel Sanctum, Eloquent ORM               |
| Database  | SQLite (dev sekarang) → PostgreSQL (target produksi)             |

## Struktur Proyek

```
smart-store/
├── backend/     # Laravel REST API (/api/v1)
└── frontend/    # React SPA
```

## Prasyarat

- PHP 8.2+ dengan ekstensi `pdo_sqlite` (sudah tersedia di XAMPP)
- Composer 2.x
- Node.js 20+ dan npm
- (Opsional) PostgreSQL 18 + Docker untuk mode produksi

## Setup Cepat

### 1. Backend

```bash
cd backend
composer install
copy .env.example .env
php artisan key:generate
php artisan migrate:fresh --seed
php artisan storage:link
php artisan serve --host=127.0.0.1 --port=8000
```

API berjalan di `http://127.0.0.1:8000/api/v1`.

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

Buka `http://localhost:5173`. Vite mem-proxy `/api` dan `/storage` ke backend `:8000`, jadi tidak perlu konfigurasi CORS saat development.

## Akun Demo

Semua akun memakai password: **`password`**

| Peran          | Login (email atau username) |
| -------------- | --------------------------- |
| Owner          | `owner` / `owner@smartstore.test` |
| Admin          | `admin` / `admin@smartstore.test` |
| Kasir          | `kasir` / `kasir@smartstore.test` |
| Staff Gudang   | `gudang` / `gudang@smartstore.test` |

## Matriks Hak Akses (Fase 1)

| Aksi                              | Owner | Admin | Kasir | Gudang |
| --------------------------------- | :---: | :---: | :---: | :----: |
| Lihat dashboard, produk, kategori, supplier | ✅ | ✅ | ✅ | ✅ |
| Tambah / ubah / nonaktifkan produk | ✅ | ✅ | ❌ | ❌ |
| Kelola kategori & supplier         | ✅ | ✅ | ❌ | ❌ |

Otorisasi backend memakai Laravel Policy (`app/Policies`). Frontend menyembunyikan tombol aksi untuk peran yang tidak berhak.

## API Endpoints (v1)

| Method | Endpoint                     | Keterangan                    |
| ------ | ---------------------------- | ----------------------------- |
| POST   | `/api/v1/auth/login`         | Login (email/username)        |
| POST   | `/api/v1/auth/logout`        | Logout (revoke token)         |
| GET    | `/api/v1/auth/me`            | Profil pengguna saat ini      |
| GET    | `/api/v1/dashboard`          | Ringkasan statistik toko      |
| GET    | `/api/v1/products`           | Daftar produk (filter, paging)|
| POST   | `/api/v1/products`           | Tambah produk                 |
| PUT    | `/api/v1/products/{id}`      | Ubah produk                   |
| DELETE | `/api/v1/products/{id}`      | Soft delete produk            |
| GET    | `/api/v1/categories`         | Daftar kategori               |
| POST   | `/api/v1/categories`         | Tambah kategori               |
| PUT    | `/api/v1/categories/{id}`    | Ubah kategori                 |
| DELETE | `/api/v1/categories/{id}`    | Hapus kategori                |
| GET    | `/api/v1/suppliers`          | Daftar supplier               |
| POST   | `/api/v1/suppliers`          | Tambah supplier               |
| PUT    | `/api/v1/suppliers/{id}`     | Ubah supplier                 |
| DELETE | `/api/v1/suppliers/{id}`     | Soft delete supplier          |

Autentikasi memakai **Bearer token** (Laravel Sanctum). Sertakan header `Authorization: Bearer <token>` dan `Accept: application/json`.

### Contoh Login

```bash
curl -X POST http://127.0.0.1:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -H "Accept: application/json" \
  -d "{\"login\":\"owner\",\"password\":\"password\"}"
```

## Testing

```bash
cd backend
php artisan test
```

Mencakup 19 feature test: autentikasi (login email/username, akun nonaktif, revoke token), RBAC, CRUD katalog, validasi SKU duplikat, filter stok menipis, dan statistik dashboard.

## Beralih ke PostgreSQL

Target produksi memakai PostgreSQL sesuai PRD. Saat server PostgreSQL tersedia:

```bash
docker compose up -d db
```

Lalu ubah `backend/.env`:

```env
DB_CONNECTION=pgsql
DB_HOST=127.0.0.1
DB_PORT=5432
DB_DATABASE=smart_store
DB_USERNAME=smart_store
DB_PASSWORD=secret
```

Jalankan `php artisan migrate:fresh --seed`. Migrasi ditulis agar kompatibel dengan PostgreSQL maupun SQLite.

## Catatan Implementasi

- Stok produk pada Fase 1 disimpan sebagai `stock_quantity` di tabel `products`. Pada Fase 2, seluruh perubahan stok akan dialihkan ke `stock_movements` + service inventaris (row locking, idempotency) sesuai PRD.
- Token autentikasi disimpan di `localStorage` untuk kemudahan development. Untuk produksi, pertimbangkan cookie-based SPA Sanctum (same domain) sesuai PRD §10.5.
- Timezone aplikasi: `Asia/Jakarta` (dapat diubah via `APP_TIMEZONE`).

## Roadmap

- **Fase 2** — Inventory core: stock movement, purchase order, stock opname, low-stock notification.
- **Fase 3** — POS, pembayaran, struk, pelanggan, riwayat penjualan.
- **Fase 4** — Laporan & ekspor PDF/Excel.
- **Fase 5** — Smart restock, sales analytics, expiration, loyalty, digital store.
