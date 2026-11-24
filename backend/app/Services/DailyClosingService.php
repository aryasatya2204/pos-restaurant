<?php

namespace App\Services;

use App\Models\TenantDailySummary;
use App\Models\TenantBalance;
use App\Services\LedgerService;
use App\Services\AuditLogService;
use Illuminate\Support\Facades\DB;
use Exception;

class DailyClosingService
{
    public function __construct(
        protected LedgerService $ledgerService
    ) {}

    /**
     * Eksekusi closing harian untuk seluruh summary ber-status OPEN pada tanggal tertentu.
     */
    public function executeDailyClosing(?string $date = null): array
    {
        $targetDate = $date ?? now()->subDay()->toDateString(); // Default H-1
        
        $query = TenantDailySummary::where('status', 'OPEN');
        if ($date) {
            $query->where('summary_date', $date);
        } else {
            $query->where('summary_date', '<=', $targetDate);
        }
        $openSummaries = $query->get();
        $processedCount = 0;
        $totalAmountTransferred = 0.00;

        foreach ($openSummaries as $summary) {
            DB::transaction(function () use ($summary, &$processedCount, &$totalAmountTransferred) {
                // Lock row summary & balance untuk cegah race condition
                /** @var TenantDailySummary $lockedSummary */
                $lockedSummary = TenantDailySummary::where('id', $summary->id)
                    ->where('status', 'OPEN')
                    ->lockForUpdate()
                    ->first();

                if (!$lockedSummary) {
                    return; // Sudah diproses sesi lain
                }

                $netIncome = (float) $lockedSummary->tenant_income;

                // 1. Update status summary ke CLOSED
                $lockedSummary->status = 'CLOSED';
                $lockedSummary->save();

                // 2. Tambahkan net income ke available_balance tenant
                /** @var TenantBalance $balance */
                $balance = TenantBalance::firstOrCreate(
                    ['tenant_id' => $lockedSummary->tenant_id],
                    ['available_balance' => 0.00, 'held_balance' => 0.00]
                );

                /** @var TenantBalance $lockedBalance */
                $lockedBalance = TenantBalance::where('id', $balance->id)
                    ->lockForUpdate()
                    ->first();

                $lockedBalance->available_balance = (float) $lockedBalance->available_balance + $netIncome;
                $lockedBalance->save();

                // 3. Catat entri mutasi ledger append-only (DAILY_INCOME)
                $this->ledgerService->record(
                    tenantId: $lockedSummary->tenant_id,
                    entryType: 'DAILY_INCOME',
                    amount: $netIncome,
                    balanceAfter: (float) $lockedBalance->available_balance,
                    referenceType: 'TenantDailySummary',
                    referenceId: $lockedSummary->id
                );

                // 4. Audit Log
                AuditLogService::log(
                    action: 'DAILY_CLOSING_EXECUTED',
                    entityType: 'TenantDailySummary',
                    entityId: $lockedSummary->id,
                    newValue: [
                        'tenant_id' => $lockedSummary->tenant_id,
                        'net_income' => $netIncome,
                        'summary_date' => $lockedSummary->summary_date->toDateString(),
                    ]
                );

                $processedCount++;
                $totalAmountTransferred += $netIncome;
            });
        }

        return [
            'summary_date' => $targetDate,
            'processed_tenants' => $processedCount,
            'total_amount_transferred' => round($totalAmountTransferred, 2),
        ];
    }
}