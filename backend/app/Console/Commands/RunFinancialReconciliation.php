<?php

namespace App\Console\Commands;

use App\Services\FinancialReconciliationService;
use Illuminate\Console\Command;

class RunFinancialReconciliation extends Command
{
    protected $signature = 'pos:reconcile {date? : Tanggal audit format YYYY-MM-DD}';
    protected $description = 'Jalankan audit rekonsiliasi keuangan transaksi dan ledger';

    public function handle(FinancialReconciliationService $reconciliationService): int
    {
        $date = $this->argument('date') ?? now()->toDateString();
        $this->info("Memulai audit rekonsiliasi keuangan untuk tanggal: {$date}...");

        $res = $reconciliationService->reconcile($date);

        if ($res['is_balanced']) {
            $this->info("STATUS: BALANCED (Data Keuangan Presisi 100%)");
        } else {
            $this->error("STATUS: DISCREPANCY DETECTED!");
        }

        $this->table(
            ['Komponen Audit Transaksi', 'Nilai (Rp)'],
            [
                ['Header Total Amount', number_format($res['transaction_audit']['header_total_amount'], 2)],
                ['Sum Hak Tenant', number_format($res['transaction_audit']['sum_tenant_share'], 2)],
                ['Sum Pendapatan Restoran', number_format($res['transaction_audit']['sum_restaurant_share'], 2)],
                ['Selisih Transaksi', number_format($res['transaction_audit']['discrepancy'], 2)],
            ]
        );

        $this->table(
            ['Komponen Audit Ledger', 'Nilai (Rp)'],
            [
                ['Total Saldo DB (Available + Held)', number_format($res['ledger_audit']['total_db_balance'], 2)],
                ['Saldo Ekspektasi Ledger', number_format($res['ledger_audit']['expected_ledger_balance'], 2)],
                ['Selisih Ledger', number_format($res['ledger_audit']['discrepancy'], 2)],
            ]
        );

        return $res['is_balanced'] ? Command::SUCCESS : Command::FAILURE;
    }
}