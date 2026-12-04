# Sistem POS Restoran & Food Court Multi-Tenant

![Laravel](https://img.shields.io/badge/Backend-Laravel_REST_API-FF2D20?style=flat-square&logo=laravel&logoColor=white)
![React](https://img.shields.io/badge/Frontend-React_%2B_Vite-61DAFB?style=flat-square&logo=react&logoColor=black)
![JWT](https://img.shields.io/badge/Auth-JWT_%2B_RBAC-000000?style=flat-square&logo=jsonwebtokens&logoColor=white)
![Docker](https://img.shields.io/badge/Container-Docker-2496ED?style=flat-square&logo=docker&logoColor=white)
![Vercel](https://img.shields.io/badge/Deploy-Vercel-000000?style=flat-square&logo=vercel&logoColor=white)

Platform **Point of Sale (POS) dan Penyelesaian Keuangan (Financial Settlement)** *full-stack* multi-tenant yang dirancang untuk restoran, *food court*, dan pusat kuliner multi-vendor. Dibangun dengan arsitektur terpisah (*decoupled*) menggunakan **Laravel REST API (`v1`)** sebagai backend dan **React (Vite)** *single-page application* (SPA) sebagai frontend, sistem ini menyatukan operasional kasir di bagian depan (*front-of-house*) dengan pembagian pendapatan otomatis, alur pemotongan (*deduction pipelines*), buku besar saldo tenant berbasis *double-entry*, persetujuan penarikan dana bertingkat, serta rekonsiliasi keuangan harian.

---

## Fitur Utama

### 1. Terminal POS Kasir (Peran `Cashier`)
* **Manajemen Pesanan & Meja:** Mendukung penetapan nomor meja (*dine-in*), metadata pesanan pesan-antar (*delivery*), serta penelusuran katalog produk multi-tenant dalam satu alur *checkout* terpadu.
* **Tahan & Lanjutkan Pesanan (*Hold & Resume*):** Menyimpan sementara pesanan pelanggan yang sedang aktif di sidebar *Held Orders* dan melanjutkannya kembali tanpa kehilangan status keranjang belanja.
* **Siklus Tagihan & Struk:** Membuat **Pre-Bill** (`PreBillModal`) untuk ditinjau pelanggan sebelum pembayaran, memproses pelunasan (`PaymentModal`), dan menerbitkan **Struk Resmi** (`OfficialReceiptModal`).
* **Keamanan Transaksi:** Pembuatan *idempotency key* di sisi klien (`utils/idempotency.js`) yang dipadukan dengan validasi backend untuk mencegah duplikasi pengiriman transaksi saat terjadi percobaan ulang jaringan (*network retries*).

### 2. Portal Merchant Tenant (Peran `Tenant`)
* **Manajemen Menu & Produk:** Operasi CRUD lengkap untuk item menu, harga, dan ketersediaan produk yang terisolasi per masing-masing tenant.
* **Analitik Penjualan & Performa:** Visualisasi tren pendapatan interaktif (`SalesTrendChart`), rincian ringkasan harian, serta pelacakan pencapaian target penjualan.
* **Buku Besar Saldo Transparan:** Visibilitas *real-time* atas penjualan kotor (*gross sales*), pembagian komisi, potongan berbasis aturan, dan saldo bersih yang tersedia (`TenantBalanceLedger`).
* **Penarikan Dana Mandiri (*Self-Service Withdrawals*):** Mengajukan permintaan pencairan dana langsung dari saldo tenant yang tersedia serta memantau status persetujuan dan pencairannya.

### 3. Tata Kelola Administrasi & Keuangan (Peran `Admin`)
* **Onboarding & Siklus Hidup Tenant:** Membuat, mengonfigurasi, mengaktifkan/menonaktifkan, dan mengelola merchant tenant beserta akun pengguna terkait.
* **Mesin Komisi & Pemotongan Dinamis:**
  * Mengatur skema komisi per tenant (`TenantCommissionScheme`) untuk membagi pendapatan secara otomatis antara pengelola utama restoran dan masing-masing tenant (`RevenueSplitCalculator`).
  * Mendefinisikan aturan pemotongan modular (`DeductionRule` & `DeductionPipeline`) untuk biaya operasional, utilitas, atau biaya platform.
* **Alur Kerja Penarikan Bertingkat:** Meninjau, menyetujui/menolak, dan menandai permintaan penarikan dana tenant sebagai selesai dengan riwayat persetujuan lengkap (`WithdrawalApproval`).
* **Penetapan Target & Pemeringkatan Tenant:** Menetapkan target penjualan berkala (`TenantTarget`) dan mengevaluasi peringkat performa merchant (`PerformanceEvaluator`).
* **Rekonsiliasi Keuangan & Jejak Audit:** Menjalankan rekonsiliasi keuangan di seluruh sistem dan memeriksa log audit yang tidak dapat diubah (`AuditLog`) untuk seluruh aktivitas administratif dan finansial.

---

## Arsitektur Sistem & Tech Stack

### Backend (`backend/`)
* **Framework:** Laravel (RESTful API `/api/v1`)
* **Autentikasi & Keamanan:**
  * Autentikasi JWT *stateless* (`JwtMiddleware`, `config/jwt.php`)
  * *Role-Based Access Control* (`RoleMiddleware`) & Isolasi Data Tenant (`EnsureTenantScope`)
  * Pengamanan respons HTTP melalui `SecurityHeadersMiddleware`
* **Pola Arsitektur:** *Layered Service-Oriented Architecture* yang memisahkan `FormRequests` (validasi), `Controllers` (orkestrasi HTTP), `Services` (logika bisnis & keuangan), `Jobs` (pemrosesan asinkron), dan `API Resources` (transformasi respons).
* **Job Keuangan Otomatis & CLI:**
  * `RunDailyClosing` (`ProcessDailyClosingJob` / `DailyClosingService`) untuk agregasi ringkasan tutup buku akhir hari.
  * `RunFinancialReconciliation` (`FinancialReconciliationService`) untuk memverifikasi integritas buku besar terhadap penyelesaian transaksi.

### Frontend (`frontend/`)
* **Framework:** React (JSX) yang ditenagai oleh Vite
* **State & Routing:** React Context API (`AuthProvider`), *custom hooks* (`useAuth`, `useDocumentTitle`), serta *routing* berbasis peran (`ProtectedRoute`) di seluruh tata letak khusus (`AdminLayout`, `TenantLayout`, `CashierLayout`).
* **API & Utilitas:** Modul layanan terpusat (`api.js`, `adminService.js`, `tenantService.js`, `cashierService.js`), pemformatan mata uang (`currency.js`), dan helper token idempotensi (`idempotency.js`).

### Infrastruktur & Deployment
* **Kontainerisasi Backend:** Konfigurasi `Dockerfile` dan `.dockerignore` siap produksi untuk *deployment* berbasis kontainer.
* **Hosting Frontend:** Aturan *rewrite* SPA yang telah dikonfigurasi sebelumnya untuk **Vercel** (`frontend/vercel.json`).

---

## Struktur Proyek

```text
pos-restaurant/
├── backend/                          # Laravel REST API (v1)
│   ├── app/
│   │   ├── Console/Commands/         # Perintah Artisan (DailyClosing, FinancialReconciliation)
│   │   ├── Http/
│   │   │   ├── Controllers/API/V1/   # Auth, HealthCheck, Product, Transaction, Admin/*, Tenant/*
│   │   │   ├── Middleware/           # JwtMiddleware, RoleMiddleware, EnsureTenantScope, SecurityHeaders
│   │   │   ├── Requests/             # Kelas validasi FormRequest berdasarkan domain
│   │   │   └── Resources/            # Transformer respons JSON API
│   │   ├── Jobs/                     # Background queue jobs (ProcessDailyClosingJob)
│   │   ├── Models/                   # Model Eloquent (Transaction, TenantBalanceLedger, Withdrawal, dll.)
│   │   └── Services/                 # Logika bisnis inti (RevenueSplitCalculator, DeductionPipeline, dll.)
│   ├── config/                       # Konfigurasi aplikasi, auth, database, JWT, queue, dan cache
│   ├── database/
│   │   ├── migrations/               # Skema relasional untuk POS, buku besar, bagi hasil, dan penarikan
│   │   └── seeders/                  # RoleSeeder, TenantSeeder, UserSeeder, DatabaseSeeder
│   ├── routes/
│   │   └── api.php                   # Endpoint API berversi (/api/v1)
│   ├── tests/                        # Suite pengujian Feature dan Unit (PHPUnit)
│   └── Dockerfile                    # Definisi build kontainer
│
└── frontend/                         # React + Vite SPA
    ├── src/
    │   ├── components/
    │   │   ├── admin/                # TenantFormModal
    │   │   ├── cashier/              # HeldOrdersSidebar, PreBillModal, PaymentModal, OfficialReceiptModal
    │   │   ├── common/               # Header, Sidebar, LiveClock, LogoutModal, Skeleton
    │   │   └── tenant/               # ProductFormModal, SalesTrendChart, WithdrawalModal
    │   ├── context/                  # AuthContext & AuthProvider
    │   ├── hooks/                    # useAuth, useDocumentTitle
    │   ├── layouts/                  # AdminLayout, CashierLayout, TenantLayout
    │   ├── pages/
    │   │   ├── admin/                # Dashboard, Tenants, Transactions, Config, Reconciliation, Withdrawals, Ranking, AuditLog
    │   │   ├── auth/                 # LoginPage
    │   │   ├── cashier/              # CashierPOSPage
    │   │   ├── common/               # ProfilePage
    │   │   └── tenant/               # Dashboard, Products, Orders, Balance
    │   ├── services/                 # Klien API Axios/Fetch per peran
    │   └── utils/                    # Pemformat mata uang & generator idempotency key
    └── vercel.json                   # Konfigurasi routing SPA Vercel
```

---

## Domain Inti Keuangan & Database

Skema relasional memodelkan ketertelusuran keuangan (*financial traceability*) secara menyeluruh dari proses *checkout* di kasir hingga pencairan dana ke merchant:

* **Identitas & Multi-Tenancy:** `roles`, `tenants`, `users`, `system_settings`, `audit_logs`
* **Katalog & Checkout POS:** `products`, `transactions` (mendukung nomor meja, metadata pesan-antar, dan batasan status), `transaction_details`, `payments`
* **Alokasi Pendapatan & Buku Besar:** `tenant_commission_schemes`, `deduction_rules`, `restaurant_revenues`, `deductions`, `tenant_balances`, `tenant_balance_ledgers`
* **Penyelesaian & Analitik:** `tenant_daily_summaries`, `tenant_targets`, `withdrawals`, `withdrawal_approvals`

---

## Ringkasan API (`/api/v1`)

| Domain | Cakupan / Akses | Kapabilitas Utama |
| :--- | :--- | :--- |
| **Sistem & Autentikasi** | Publik / Terautentikasi | Pemeriksaan kesehatan sistem (`HealthCheckController`), login JWT, pembaruan token, profil (`AuthController`) |
| **POS & Katalog** | Kasir / Terautentikasi | Daftar produk aktif (`ProductController`), pembuatan pesanan, pelunasan pembayaran, riwayat pesanan (`TransactionController`) |
| **Portal Tenant** | `tenant` + `EnsureTenantScope` | CRUD menu (`ProductManagementController`), saldo & riwayat buku besar (`TenantBalanceController`), ringkasan KPI (`TenantPerformanceController`), permintaan pencairan dana (`TenantWithdrawalController`) |
| **Administrasi** | `admin` | CRUD tenant (`TenantManagementController`), skema komisi (`CommissionSchemeController`), aturan pemotongan (`DeductionRuleController`), target & pemeringkatan (`TenantTargetController`, `TenantRankingController`), persetujuan penarikan (`AdminWithdrawalController`), rekonsiliasi (`AdminReconciliationController`), log audit (`AdminAuditLogController`) |

---

## Panduan Memulai (Getting Started)

### Prasyarat
* PHP >= 8.2 & Composer
* Node.js >= 18.x & npm
* Database Relasional (PostgreSQL atau MySQL)

### 1. Pengaturan Backend

```bash
cd backend

# Instal dependensi PHP
composer install

# Konfigurasi variabel lingkungan (environment)
cp .env.example .env
php artisan key:generate
php artisan jwt:secret
```

Perbarui file `.env` dengan kredensial database Anda (`DB_CONNECTION`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`), lalu jalankan migrasi dan *seeder*:

```bash
# Jalankan migrasi database dan seeder awal (Roles, Tenants, Users)
php artisan migrate --seed

# Jalankan server API lokal
php artisan serve
```

*(Opsional)* Jalankan *queue worker* apabila menjalankan *job* tutup buku harian secara asinkron:

```bash
php artisan queue:work
```

### 2. Pengaturan Frontend

```bash
cd frontend

# Instal dependensi JavaScript
npm install

# Jalankan server pengembangan Vite
npm run dev
```

Pastikan URL dasar API pada `frontend/src/config/constants.js` (atau variabel `.env` Vite Anda) mengarah ke backend Laravel yang sedang berjalan (contoh: `http://localhost:8000/api/v1`).

---

## Operasi Terjadwal & Pengujian

### Perintah Keuangan Artisan
Jalankan operasi keuangan secara manual atau terjadwal melalui *cron* dari direktori `backend/`:

```bash
# Jalankan tutup buku akhir hari dan buat ringkasan harian tenant
php artisan app:run-daily-closing

# Jalankan rekonsiliasi keuangan di seluruh transaksi, buku besar, dan saldo
php artisan app:run-financial-reconciliation
```

### Menjalankan Pengujian (Testing)

```bash
cd backend
php artisan test
```

---

## Deployment

* **Backend (Docker):**
  ```bash
  cd backend
  docker build -t pos-restaurant-backend .
  docker run -p 8000:8000 --env-file .env pos-restaurant-backend
  ```
* **Frontend (Vercel):**
  Hubungkan direktori `frontend/` ke Vercel. Pengalihan rute (*routing fallback*) sisi klien SPA telah dikonfigurasi sebelumnya di dalam `frontend/vercel.json`.
