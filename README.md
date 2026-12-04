```markdown
# Multi-Tenant Restaurant & Food Court POS System

![Laravel](https://img.shields.io/badge/Backend-Laravel_REST_API-FF2D20?style=flat-square&logo=laravel&logoColor=white)
![React](https://img.shields.io/badge/Frontend-React_%2B_Vite-61DAFB?style=flat-square&logo=react&logoColor=black)
![JWT](https://img.shields.io/badge/Auth-JWT_%2B_RBAC-000000?style=flat-square&logo=jsonwebtokens&logoColor=white)
![Docker](https://img.shields.io/badge/Container-Docker-2496ED?style=flat-square&logo=docker&logoColor=white)
![Vercel](https://img.shields.io/badge/Deploy-Vercel-000000?style=flat-square&logo=vercel&logoColor=white)

A full-stack, multi-tenant **Point of Sale (POS) and Financial Settlement Platform** engineered for restaurants, food courts, and multi-vendor culinary spaces. Built with a decoupled **Laravel REST API (`v1`)** backend and a **React (Vite)** single-page application frontend, the system unifies front-of-house cashier operations with automated revenue splitting, deduction pipelines, double-entry tenant balance ledgers, multi-stage withdrawal approvals, and daily financial reconciliation.

---

## Key Features

### 1. Cashier POS Terminal (`Cashier` Role)
* **Order & Table Management:** Supports dine-in table assignments, delivery order metadata, and multi-tenant product catalog browsing in a unified checkout flow.
* **Hold & Resume Orders:** Park active customer orders in the Held Orders sidebar and resume them seamlessly without losing cart state.
* **Billing & Receipt Lifecycle:** Generate **Pre-Bills** (`PreBillModal`) for customer review prior to payment, process settlements (`PaymentModal`), and issue **Official Receipts** (`OfficialReceiptModal`).
* **Transaction Safety:** Client-side idempotency key generation (`utils/idempotency.js`) paired with backend validation prevents duplicate transaction submissions during network retries.

### 2. Tenant Merchant Portal (`Tenant` Role)
* **Menu & Product Management:** Full CRUD operations for tenant-scoped menu items, pricing, and availability.
* **Sales & Performance Analytics:** Interactive revenue trend visualizations (`SalesTrendChart`), daily summary breakdowns, and target achievement tracking.
* **Transparent Balance Ledger:** Real-time visibility into gross sales, commission splits, rule-based deductions, and net available balance (`TenantBalanceLedger`).
* **Self-Service Withdrawals:** Submit payout requests directly from available tenant balances and track approval/disbursement statuses.

### 3. Administrative & Financial Governance (`Admin` Role)
* **Tenant Onboarding & Lifecycle:** Create, configure, activate/deactivate, and manage merchant tenants and their associated user accounts.
* **Dynamic Commission & Deduction Engine:**
  * Configure per-tenant commission schemes (`TenantCommissionScheme`) to automatically split revenue between the central restaurant operator and individual tenants (`RevenueSplitCalculator`).
  * Define modular deduction rules (`DeductionRule` & `DeductionPipeline`) for operational fees, utilities, or platform charges.
* **Multi-Stage Withdrawal Workflow:** Review, approve/reject, and mark tenant withdrawal requests as completed with full approval history (`WithdrawalApproval`).
* **Target Setting & Tenant Ranking:** Set periodic sales targets (`TenantTarget`) and evaluate merchant performance rankings (`PerformanceEvaluator`).
* **Financial Reconciliation & Audit Trail:** Run system-wide financial reconciliations and inspect immutable audit logs (`AuditLog`) across all administrative and financial actions.

---

## System Architecture & Tech Stack

### Backend (`backend/`)
* **Framework:** Laravel (RESTful API `/api/v1`)
* **Authentication & Security:**
  * Stateless JWT Authentication (`JwtMiddleware`, `config/jwt.php`)
  * Role-Based Access Control (`RoleMiddleware`) & Tenant Data Isolation (`EnsureTenantScope`)
  * Hardened HTTP responses via `SecurityHeadersMiddleware`
* **Architecture Pattern:** Layered Service-Oriented Architecture separating `FormRequests` (validation), `Controllers` (HTTP orchestration), `Services` (business & financial logic), `Jobs` (asynchronous processing), and `API Resources` (response transformation).
* **Automated Financial Jobs & CLI:**
  * `RunDailyClosing` (`ProcessDailyClosingJob` / `DailyClosingService`) for end-of-day summary aggregation.
  * `RunFinancialReconciliation` (`FinancialReconciliationService`) for verifying ledger integrity against transaction settlements.

### Frontend (`frontend/`)
* **Framework:** React (JSX) powered by Vite
* **State & Routing:** React Context API (`AuthProvider`), custom hooks (`useAuth`, `useDocumentTitle`), and role-guarded routing (`ProtectedRoute`) across dedicated layouts (`AdminLayout`, `TenantLayout`, `CashierLayout`).
* **API & Utilities:** Centralized service modules (`api.js`, `adminService.js`, `tenantService.js`, `cashierService.js`), currency formatting (`currency.js`), and idempotency token helpers (`idempotency.js`).

### Infrastructure & Deployment
* **Backend Containerization:** Production-ready `Dockerfile` and `.dockerignore` for containerized deployment.
* **Frontend Hosting:** Pre-configured SPA rewrite rules for **Vercel** (`frontend/vercel.json`).

---

## Project Structure

```text
pos-restaurant/
├── backend/                          # Laravel REST API (v1)
│   ├── app/
│   │   ├── Console/Commands/         # Artisan commands (DailyClosing, FinancialReconciliation)
│   │   ├── Http/
│   │   │   ├── Controllers/API/V1/   # Auth, HealthCheck, Product, Transaction, Admin/*, Tenant/*
│   │   │   ├── Middleware/           # JwtMiddleware, RoleMiddleware, EnsureTenantScope, SecurityHeaders
│   │   │   ├── Requests/             # FormRequest validation classes by domain
│   │   │   └── Resources/            # JSON API response transformers
│   │   ├── Jobs/                     # Background queue jobs (ProcessDailyClosingJob)
│   │   ├── Models/                   # Eloquent models (Transaction, TenantBalanceLedger, Withdrawal, etc.)
│   │   └── Services/                 # Core business logic (RevenueSplitCalculator, DeductionPipeline, etc.)
│   ├── config/                       # App, auth, database, JWT, queue, and cache configs
│   ├── database/
│   │   ├── migrations/               # Relational schema for POS, ledgers, splits, and withdrawals
│   │   └── seeders/                  # RoleSeeder, TenantSeeder, UserSeeder, DatabaseSeeder
│   ├── routes/
│   │   └── api.php                   # Versioned API endpoints (/api/v1)
│   ├── tests/                        # Feature and Unit test suites (PHPUnit)
│   └── Dockerfile                    # Container build definition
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
    │   ├── services/                 # Axios/Fetch API clients per role
    │   └── utils/                    # Currency formatter & idempotency key generator
    └── vercel.json                   # Vercel SPA routing configuration

```

---

## Core Financial & Database Domain

The relational schema models end-to-end financial traceability from point-of-sale checkout to merchant payout:

* **Identity & Multi-Tenancy:** `roles`, `tenants`, `users`, `system_settings`, `audit_logs`
* **Catalog & POS Checkout:** `products`, `transactions` (supporting table numbers, delivery metadata, and status constraints), `transaction_details`, `payments`
* **Revenue Allocation & Ledgers:** `tenant_commission_schemes`, `deduction_rules`, `restaurant_revenues`, `deductions`, `tenant_balances`, `tenant_balance_ledgers`
* **Settlements & Analytics:** `tenant_daily_summaries`, `tenant_targets`, `withdrawals`, `withdrawal_approvals`

---

## API Overview (`/api/v1`)

| Domain | Scope / Access | Key Capabilities |
| --- | --- | --- |
| **System & Auth** | Public / Authenticated | Health check (`HealthCheckController`), JWT login, token refresh, profile (`AuthController`) |
| **POS & Catalog** | Cashier / Authenticated | Active product listing (`ProductController`), order creation, payment settlement, order history (`TransactionController`) |
| **Tenant Portal** | `tenant` + `EnsureTenantScope` | Menu CRUD (`ProductManagementController`), balance & ledger history (`TenantBalanceController`), KPI summary (`TenantPerformanceController`), payout requests (`TenantWithdrawalController`) |
| **Administration** | `admin` | Tenant CRUD (`TenantManagementController`), commission schemes (`CommissionSchemeController`), deduction rules (`DeductionRuleController`), targets & rankings (`TenantTargetController`, `TenantRankingController`), withdrawal approvals (`AdminWithdrawalController`), reconciliation (`AdminReconciliationController`), audit logs (`AdminAuditLogController`) |

---

## Getting Started

### Prerequisites

* **PHP** >= 8.2 & **Composer**
* **Node.js** >= 18.x & **npm**
* **Relational Database** (PostgreSQL or MySQL)

### 1. Backend Setup

```bash
cd backend

# Install PHP dependencies
composer install

# Configure environment variables
cp .env.example .env
php artisan key:generate
php artisan jwt:secret

```

Update `.env` with your database credentials (`DB_CONNECTION`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`), then run migrations and seeders:

```bash
# Run database migrations and initial seeders (Roles, Tenants, Users)
php artisan migrate --seed

# Start the local API server
php artisan serve

```

*(Optional)* Start the queue worker if running daily closing jobs asynchronously:

```bash
php artisan queue:work

```

### 2. Frontend Setup

```bash
cd frontend

# Install JavaScript dependencies
npm install

# Start the Vite development server
npm run dev

```

Ensure the API base URL in `frontend/src/config/constants.js` (or your `.env` Vite variable) points to your running Laravel backend (e.g., `http://localhost:8000/api/v1`).

---

## Scheduled Operations & Testing

### Artisan Financial Commands

Run manual or cron-scheduled financial operations from `backend/`:

```bash
# Execute end-of-day closing and generate tenant daily summaries
php artisan app:run-daily-closing

# Execute financial reconciliation across transactions, ledgers, and balances
php artisan app:run-financial-reconciliation

```

### Running Tests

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
Connect the `frontend/` directory to Vercel. SPA client-side routing fallback is pre-configured in `frontend/vercel.json`.

```

Struktur dan detail teknis dalam `README.md` di atas disusun langsung berdasarkan arsitektur backend Laravel (`API/V1`), skema migrasi database, service finansial, serta komponen frontend React (Vite) pada repositori `aryasatya2204/pos-restaurant`[cite: 1].

```
