<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\ProductController;
use App\Http\Controllers\Api\V1\TransactionController;
use App\Http\Controllers\Api\V1\HealthCheckController;
use App\Http\Controllers\Api\V1\Admin\TenantManagementController;
use App\Http\Controllers\Api\V1\Admin\CommissionSchemeController;
use App\Http\Controllers\Api\V1\Admin\DeductionRuleController;
use App\Http\Controllers\Api\V1\Admin\TenantTargetController;
use App\Http\Controllers\Api\V1\Admin\TenantRankingController;
use App\Http\Controllers\Api\V1\Admin\AdminWithdrawalController;
use App\Http\Controllers\Api\V1\Admin\AdminReconciliationController;
use App\Http\Controllers\Api\V1\Admin\AdminAuditLogController;
use App\Http\Controllers\Api\V1\Tenant\ProductManagementController;
use App\Http\Controllers\Api\V1\Tenant\TenantPerformanceController;
use App\Http\Controllers\Api\V1\Tenant\TenantBalanceController;
use App\Http\Controllers\Api\V1\Tenant\TenantWithdrawalController;

Route::prefix('v1')->group(function () {

    // Health Check Endpoint (Public)
    Route::get('health', [HealthCheckController::class, 'check']);

    // Auth Routes (Public) dengan Rate Limiting Login
    Route::prefix('auth')->group(function () {
        Route::post('login', [AuthController::class, 'login'])->middleware('throttle:login');

        Route::middleware(['jwt.auth'])->group(function () {
            Route::post('logout', [AuthController::class, 'logout']);
            Route::get('me', [AuthController::class, 'me']);
            Route::put('profile', [AuthController::class, 'updateProfile']);
        });
    });

    // Protected Routes (JWT Required + Global API Throttle)
    Route::middleware(['jwt.auth', 'throttle:api'])->group(function () {

        // Endpoint Produk Kasir & Admin
        Route::get('products', [ProductController::class, 'index'])
            ->middleware('role:KASIR,ADMIN');

        // Transaksi Kasir & Struk
        Route::middleware(['role:KASIR,ADMIN'])->group(function () {
            Route::get('transactions', [TransactionController::class, 'index']);
            Route::post('transactions', [TransactionController::class, 'store']);

            Route::get('transactions/unpaid', [TransactionController::class, 'unpaid']);
            Route::post('transactions/{id}/items', [TransactionController::class, 'addItems']);
            Route::post('transactions/{id}/pay', [TransactionController::class, 'pay']);
        });
        Route::get('transactions/{id}', [TransactionController::class, 'show']);

        // Admin Management Routes
        Route::prefix('admin')->middleware(['role:ADMIN'])->group(function () {
            Route::get('tenants', [TenantManagementController::class, 'index']);
            Route::post('tenants', [TenantManagementController::class, 'store']);
            Route::get('tenants/{id}', [TenantManagementController::class, 'show']);
            Route::put('tenants/{id}', [TenantManagementController::class, 'update']);

            Route::get('commission-schemes', [CommissionSchemeController::class, 'index']);
            Route::post('commission-schemes', [CommissionSchemeController::class, 'store']);

            Route::get('deduction-rules', [DeductionRuleController::class, 'index']);
            Route::post('deduction-rules', [DeductionRuleController::class, 'store']);
            Route::put('deduction-rules/{id}', [DeductionRuleController::class, 'update']);

            Route::get('tenant-targets', [TenantTargetController::class, 'index']);
            Route::post('tenant-targets', [TenantTargetController::class, 'store']);

            Route::get('tenant-ranking', [TenantRankingController::class, 'index']);

            Route::get('withdrawals', [AdminWithdrawalController::class, 'index']);
            Route::put('withdrawals/{id}/approve', [AdminWithdrawalController::class, 'approve']);
            Route::put('withdrawals/{id}/reject', [AdminWithdrawalController::class, 'reject']);
            Route::put('withdrawals/{id}/complete', [AdminWithdrawalController::class, 'complete']);

            Route::get('reconciliation', [AdminReconciliationController::class, 'index']);
            Route::post('trigger-closing', [AdminReconciliationController::class, 'triggerClosing']);

            // M7: Admin Audit Log Viewer
            Route::get('audit-logs', [AdminAuditLogController::class, 'index']);
        });

        // Tenant Portal Routes (Scope Tenant Protected)
        Route::prefix('tenant')->middleware(['role:TENANT', 'tenant.scope'])->group(function () {
            Route::get('products', [ProductManagementController::class, 'index']);
            Route::post('products', [ProductManagementController::class, 'store']);
            Route::put('products/{id}', [ProductManagementController::class, 'update']);
            Route::delete('products/{id}', [ProductManagementController::class, 'destroy']);

            Route::get('performance', [TenantPerformanceController::class, 'show']);

            Route::get('orders', [TransactionController::class, 'tenantOrders']);
            Route::patch('order-details/{detailId}/deliver', [TransactionController::class, 'markAsDelivered']);

            Route::get('balance', [TenantBalanceController::class, 'show']);
            Route::get('ledgers', [TenantBalanceController::class, 'ledgers']);
            Route::get('withdrawals', [TenantWithdrawalController::class, 'index']);
            Route::post('withdrawals', [TenantWithdrawalController::class, 'store']);
        });
    });
});
