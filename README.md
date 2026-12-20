# School Inventory API

Backend REST API **Sistem Inventaris Sekolah** untuk mengelola katalog barang, peminjaman oleh siswa/guru, pengembalian barang, serta pencatatan aktivitas (audit log). Dibangun dengan **Node.js, Express.js, dan MongoDB (Mongoose)** menggunakan arsitektur **Controller → Service → Model**.

> **Demo online:** `https://school-inventory-apii-a4wns13ar-serapwine03-1528.vercel.app/` | **Swagger:** `https://school-inventory-apii-a4wns13ar-serapwine03-1528.vercel.app/api-docs/`


## Daftar Isi
- [Fitur](#fitur)
- [Teknologi](#teknologi)
- [Alur Status Peminjaman](#alur-status-peminjaman)
- [Struktur Folder](#struktur-folder)
- [Instalasi](#instalasi)
- [Environment Variable](#environment-variable)
- [Menjalankan Aplikasi](#menjalankan-aplikasi)
- [Testing](#testing)
- [Dokumentasi API](#dokumentasi-api)
- [Ringkasan Endpoint](#ringkasan-endpoint)
- [Struktur Database](#struktur-database)
- [Keamanan](#keamanan)
- [Deployment (Vercel)](#deployment-vercel)

## Fitur
- **Autentikasi & otorisasi** berbasis JWT dengan dua role: `user` dan `admin`.
- **CRUD kategori dan barang**; barang mendukung *search*, *filter* (kategori, kondisi), *sorting*, dan *pagination*. Penghapusan memakai *soft delete*.
- **Peminjaman** dengan validasi stok di sisi server, stok berkurang otomatis saat disetujui, dan *snapshot* nama & kategori barang pada setiap peminjaman.
- **Pengembalian** diajukan user dan diverifikasi admin; stok kembali otomatis dan peminjaman ditutup.
- **Activity log** otomatis untuk login, registrasi, peminjaman, pengembalian, dan perubahan data oleh admin, dengan filter tipe aktivitas dan rentang tanggal.
- **Endpoint callback sistem eksternal** yang dilindungi **API Key** (`x-api-key`) dan dibatasi *rate limiting*.
- **Validasi input** (express-validator) dan **global error handling** dengan status code HTTP yang konsisten.
- **Dokumentasi Swagger** interaktif, **koleksi Postman**, dan **automated test** (Jest + Supertest).

## Teknologi
| Kebutuhan | Teknologi |
|---|---|
| Runtime | Node.js |
| Framework | Express.js 5 |
| Database | MongoDB + Mongoose |
| Autentikasi | JSON Web Token (jsonwebtoken), bcryptjs |
| Validasi | express-validator |
| Keamanan tambahan | express-rate-limit (callback eksternal) |
| Dokumentasi | Swagger UI (OpenAPI 3), Postman |
| Testing | Jest, Supertest |
| Hosting | Vercel (Serverless Function) + MongoDB Atlas |

## Alur Status Peminjaman
```mermaid
flowchart LR
    A[pending] -->|admin approve, stok berkurang| B[approved]
    A -->|admin reject, stok tetap| C[rejected]
    B -->|admin serahkan barang| D[borrowed]
    D -->|return diverifikasi, stok kembali| E[returned]
    D -->|lewat jatuh tempo, otomatis| F[overdue]
    F -->|return diverifikasi, stok kembali| E
```
Status hanya boleh maju sesuai alur di atas (tidak boleh melompat). Stok tidak pernah bernilai negatif karena dicek dan dikurangi dalam satu operasi atomik.

## Struktur Folder
```
src/
├── config/       koneksi database
├── controller/   menerima request dan mengirim response
├── service/      business logic (validasi stok, alur status, activity log)
├── model/        schema Mongoose (+ auditPlugin untuk field wajib)
├── route/        definisi endpoint
├── middleware/   protect, restrictTo, apiKey, validate, logger, errorHandler
├── validator/    aturan express-validator
├── util/         AppError, catchAsync, jwt, helper query
├── docs/         spesifikasi OpenAPI untuk Swagger
├── app.js        konfigurasi Express
└── server.js     entry point
api/              entry point serverless untuk Vercel
scripts/          seed data dan tes koneksi
tests/            automated test
postman/          koleksi dan environment Postman
vercel.json       konfigurasi routing dan bundling Vercel
```

## Instalasi
**Prasyarat:** Node.js (disarankan versi LTS terbaru) dan MongoDB lokal atau akun MongoDB Atlas.

```bash
# 1. Clone repository
git clone https://github.com/lyinncte/school-inventory-api.git
cd school-inventory-api

# 2. Pasang dependensi
npm install

# 3. Salin file environment lalu isi nilainya
cp .env.example .env        # Windows (CMD): copy .env.example .env
```

## Environment Variable
Isi file `.env` (jangan di-commit). Contoh ada di `.env.example`.

| Variabel | Keterangan | Contoh |
|---|---|---|
| `PORT` | Port server | `3000` |
| `NODE_ENV` | Mode aplikasi | `development` |
| `MONGO_URI` | Connection string MongoDB beserta nama database | `mongodb://127.0.0.1:27017/school-inventory` |
| `JWT_SECRET` | Kunci penandatangan token JWT | string acak yang panjang |
| `JWT_EXPIRES_IN` | Masa berlaku token | `7d` |
| `EXTERNAL_API_KEY` | API Key endpoint callback eksternal | string acak |
| `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Akun admin yang dibuat oleh `npm run seed` | `admin@sekolah.sch.id` |
| `VERCEL` | Diisi otomatis oleh Vercel (tidak perlu diatur manual) | - |
| `MONGO_URI_TEST` | Database khusus automated test (nama wajib mengandung `test`) | `mongodb://127.0.0.1:27017/school-inventory-test` |

## Menjalankan Aplikasi
```bash
npm run seed    # membuat 1 admin, 4 kategori, dan 20 barang (aman dijalankan berulang)
npm run dev     # mode development (nodemon)
npm start       # mode produksi
```
Server berjalan di `http://localhost:3000`. Akun admin bawaan seed: `admin@sekolah.sch.id` / `Admin123!` (**ganti untuk penggunaan nyata**).

## Testing
**Automated test (Jest + Supertest)** menguji alur utama, termasuk skenario stok habis dan peminjaman gagal.
```bash
# pastikan MONGO_URI_TEST sudah diisi di .env
npm test
```
**Manual (Postman):** impor dua file di folder `postman/`, pilih environment *School Inventory - Local*, isi variabel `apiKey` dengan nilai `EXTERNAL_API_KEY`, lalu jalankan koleksi lewat *Collection Runner*.

## Dokumentasi API
Setelah server berjalan, buka **Swagger UI** di:

```
http://localhost:3000/api-docs
```
Cara memakai: login lewat `POST /api/auth/login`, salin `token`, klik tombol **Authorize**, lalu tempel token. Spesifikasi mentah (OpenAPI JSON) tersedia di `/api-docs.json`.

## Ringkasan Endpoint
Akses: **Publik** = tanpa login, **User/Admin** = JWT dengan role terkait, **API Key** = header `x-api-key`.

| Resource | Method & Endpoint | Akses |
|---|---|---|
| Auth | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` | Publik / Publik / Login |
| Category | `GET /api/categories`, `GET /api/categories/:id` | Publik |
| | `POST`, `PUT /:id`, `DELETE /:id` pada `/api/categories` | Admin |
| Item | `GET /api/items` (search, filter, sort, pagination), `GET /api/items/:id` | Publik |
| | `POST`, `PUT /:id`, `DELETE /:id` pada `/api/items` | Admin |
| Loan | `POST /api/loans`, `GET /api/loans/my`, `GET /api/loans/my/:id` | User |
| | `GET /api/loans`, `GET /api/loans/:id`, `PATCH /api/loans/:id/status` | Admin |
| Return | `POST /api/returns`, `GET /api/returns/my` | User |
| | `GET /api/returns`, `PATCH /api/returns/:id/verify` | Admin |
| Activity Log | `GET /api/activity-logs/my` | User |
| | `GET /api/activity-logs` (filter `activityType`, `startDate`, `endDate`) | Admin |
| External | `POST /api/external/activity` | API Key |

## Struktur Database
Enam collection di MongoDB: `users`, `categories`, `items`, `loans`, `returns`, dan `activity_logs`.

- `items.category` → `categories`
- `loans.user` → `users`, `loans.item` → `items` (+ `itemSnapshot` berisi nama & kategori barang saat transaksi)
- `returns.loan` → `loans`, `returns.user` → `users`
- `activity_logs.user` → `users`

Setiap dokumen memiliki field wajib `created_by`, `updated_by`, `created_at`, `updated_at`, dan `archived`.

## Keamanan
- Password disimpan dalam bentuk hash (bcrypt).
- Kredensial (JWT secret, API Key, connection string) hanya di `.env` yang tidak ter-commit.
- Role admin tidak dapat diperoleh lewat registrasi publik.
- Jumlah pinjam divalidasi terhadap stok terkini di server, bukan dari nilai client.
- API Key dibandingkan dengan *timing-safe compare*, dan endpoint callback dibatasi 60 request per menit.

## Deployment (Vercel)
Proyek ini dapat dijalankan secara online di **Vercel** sebagai Serverless Function. Karena Vercel tidak memakai `app.listen()`, aplikasi dibungkus oleh `api/index.js`, sedangkan `vercel.json` mengarahkan seluruh URL ke fungsi tersebut dan menyertakan aset Swagger saat bundling.

### Prasyarat
- Kode sudah ada di GitHub
- Database memakai **MongoDB Atlas** (bukan `localhost`)
- Akun Vercel (login dengan akun GitHub di [vercel.com](https://vercel.com))

### Langkah deploy
1. **MongoDB Atlas:** buka *Network Access*, klik *Add IP Address*, pilih *Allow Access from Anywhere* (`0.0.0.0/0`). Vercel memakai IP yang berubah-ubah, sehingga IP tetap tidak dapat didaftarkan. Keamanan tetap dijaga oleh username dan password pada `MONGO_URI`.
2. **Vercel:** klik *Add New... → Project*, pilih repository ini, lalu *Import*. Biarkan *Root Directory* tetap `./`.
3. Buka bagian **Environment Variables** dan isi:

| Key | Value |
|---|---|
| `MONGO_URI` | Connection string MongoDB Atlas (sertakan nama database) |
| `JWT_SECRET` | String rahasia (berbeda dari development) |
| `JWT_EXPIRES_IN` | Misalnya `7d` |
| `EXTERNAL_API_KEY` | String rahasia untuk endpoint callback eksternal |
| `NODE_ENV` | `production` |

4. Klik **Deploy** dan tunggu build selesai. Vercel akan memberikan URL publik.
5. **Isi data awal (sekali saja)** dari komputer lokal dengan `MONGO_URI` yang mengarah ke database Atlas yang sama: `npm run seed`.

### Verifikasi
- Buka `https://school-inventory-apii-a4wns13ar-serapwine03-1528.vercel.app/` untuk melihat response JSON `School Inventory API berjalan`.
- Buka `https://school-inventory-apii-a4wns13ar-serapwine03-1528.vercel.app/api-docs/` untuk Swagger UI.
- Uji endpoint lewat Postman dengan mengganti variabel `baseUrl` ke URL Vercel.

### Troubleshooting
| Masalah | Penyebab | Solusi |
|---|---|---|
| Error 500 `Cannot find module` | Huruf besar/kecil nama file tidak cocok (Vercel memakai Linux yang *case-sensitive*) | Samakan penulisan `require(...)` dengan nama file sebenarnya |
| Response 500 `Koneksi database gagal` | IP Vercel belum diizinkan di Atlas, atau `MONGO_URI` salah | Pastikan `0.0.0.0/0` berstatus *Active* dan `MONGO_URI` benar di Environment Variables |
| Swagger tampil tanpa CSS/JS | Aset statis tidak tersedia di serverless | Sudah ditangani: aset dimuat dari CDN dan `vercel.json` memuat `includeFiles` |
| *Try it out* di Swagger gagal | URL server mengarah ke `localhost` | Sudah ditangani: `servers` memakai URL relatif `/` dan CORS diaktifkan |
| Perubahan variabel tidak berpengaruh | Environment Variable hanya terbaca saat build | Lakukan *Redeploy* setelah mengubah variabel |

Setiap `git push` ke branch `main` akan otomatis memicu deploy ulang.

## Penulis
MUHAMMAD DZAKKY, SMKN 12 Kab.Tangerang