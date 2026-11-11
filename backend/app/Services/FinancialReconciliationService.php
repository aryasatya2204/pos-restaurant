<?php

namespace App\Services;

use App\Models\Transaction;
use App\Models\TransactionDetail;
use App\Models\TenantBalance;
use App\Models\TenantBalanceLedger;
use Illuminate\Support\Facades\DB;

class FinancialReconciliationService
{
    /**
     * Audit rekonsiliasi matematik keuangan untuk tanggal spesifik.
     */
    public function reconcile(string $date): array
    {
        // 1. Audit Transaksi Kasir vs Split Revenue (Hak Tenant + Pendapatan Restoran)
        $txHeaderTotal = (float) Transaction::whereDate('transaction_date', $date)
            ->where('status', 'COMPLETED')
            ->sum('total_amount');

        $detailTenantShareTotal = (float) TransactionDetail::whereHas('transaction', function ($q) use ($date) {
            $q->whereDate('transaction_date', $date)->where('status', 'COMPLETED');
        })->sum('tenant_share_amount');

        $detailRestaurantShareTotal = (float) TransactionDetail::whereHas('transaction', function ($q) use ($date) {
            $q->whereDate('transaction_date', $date)->where('status', 'COMPLETED');
        })->sum('restaurant_share_amount');

        $splitSumTotal = round($detailTenantShareTotal + $detailRestaurantShareTotal, 2);
        $transactionDiscrepancy = round($txHeaderTotal - $splitSumTotal, 2);

        // 2. Audit Integritas Ledger vs Saldo Database Saat Ini
        $totalCurrentAvailable = (float) TenantBalance::sum('available_balance');
        $totalCurrentHeld = (float) TenantBalance::sum('held_balance');
        $totalBalanceInDB = round($totalCurrentAvailable + $totalCurrentHeld, 2);

        // Hitung total mutasi ledger append-only
        $ledgerIncomeSum = (float) TenantBalanceLedger::where('entry_type', 'DAILY_INCOME')->sum('amount');
        $ledgerPaidSum = (float) TenantBalanceLedger::where('entry_type', 'WITHDRAWAL_PAID')->sum('amount');
        $expectedLedgerBalance = round($ledgerIncomeSum - $ledgerPaidSum, 2);

        $ledgerDiscrepancy = round($totalBalanceInDB - $expectedLedgerBalance, 2);

        $isBalanced = ($transactionDiscrepancy === 0.00) && ($ledgerDiscrepancy === 0.00);

        return [
            'reconciliation_date' => $date,
            'is_balanced' => $isBalanced,
            'transaction_audit' => [
                'header_total_amount' => $txHeaderTotal,
                'sum_tenant_share' => $detailTenantShareTotal,
                'sum_restaurant_share' => $detailRestaurantShareTotal,
                'calculated_split_total' => $splitSumTotal,
                'discrepancy' => $transactionDiscrepancy,
            ],
            'ledger_audit' => [
                'current_available_balance' => $totalCurrentAvailable,
                'current_held_balance' => $totalCurrentHeld,
                'total_db_balance' => $totalBalanceInDB,
                'expected_ledger_balance' => $expectedLedgerBalance,
                'discrepancy' => $ledgerDiscrepancy,
            ],
        ];
    }
}