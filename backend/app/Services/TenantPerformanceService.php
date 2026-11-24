<?php

namespace App\Services;

use App\Models\Tenant;
use App\Models\TenantTarget;
use App\Models\TenantDailySummary;
use App\Services\PerformanceEvaluator;
use App\Services\DeductionService;
use App\Services\AuditLogService;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\Collection;

class TenantPerformanceService
{
    public function __construct(
        protected PerformanceEvaluator $evaluator,
        protected DeductionService $deductionService
    ) {}

    public function getTargets(): Collection
    {
        return TenantTarget::with('tenant')
            ->orderBy('tenant_id')
            ->orderByDesc('valid_from')
            ->orderByDesc('id')
            ->get();
    }

    public function createTarget(array $data): TenantTarget
    {
        // Tutup target aktif sebelumnya untuk tenant yang sama agar tidak bentrok
        TenantTarget::where('tenant_id', $data['tenant_id'])
            ->whereNull('valid_to')
            ->where('valid_from', '<=', $data['valid_from'])
            ->update(['valid_to' => $data['valid_from']]);

        $target = TenantTarget::create([
            'tenant_id' => $data['tenant_id'],
            'period_type' => $data['period_type'],
            'target_amount' => $data['target_amount'],
            'income_basis' => $data['income_basis'] ?? 'TENANT_SHARE',
            'green_min_pct' => $data['green_min_pct'] ?? 100.00,
            'yellow_min_pct' => $data['yellow_min_pct'] ?? 75.00, 'valid_from' =>$data['valid_from'],
            'valid_to' => $data['valid_to'] ?? null,
        ]);

        AuditLogService::log(
            action: 'CREATE_TENANT_TARGET',
            entityType: 'TenantTarget',
            entityId: $target->id,
            newValue: $target->toArray()
        );

        return $target;
    }

    /**
     * Mengambil performa tenant spesifik (mendukung target DAILY, WEEKLY, MONTHLY, CUSTOM).
     */
    public function getPerformanceForTenant(int $tenantId, string$date): array
    {
        $tenant = Tenant::findOrFail($tenantId);

        // Ambil target aktif untuk tanggal tersebut
        $target =$this->getActiveTarget($tenantId,$date);
        $periodType =$target ? $target->period_type : 'DAILY';$incomeBasis = $target ? ($target->income_basis ?? 'TENANT_SHARE') : 'TENANT_SHARE';
        $targetAmount = $target ? (float) $target->target_amount : 0.00;
        $greenMin = $target ? (float) $target->green_min_pct : 100.00;
        $yellowMin = $target ? (float) $target->yellow_min_pct : 75.00;

        // Hitung realisasi akumulasi sesuai period_type target (DAILY / WEEKLY / MONTHLY / CUSTOM)
        $targetRealization = $this->calculateTargetRealization($tenantId, $date,$target);
        $eval =$this->evaluator->evaluate($targetRealization,$targetAmount, $greenMin,$yellowMin);

        $summary = TenantDailySummary::where('tenant_id',$tenantId)
            ->where('summary_date', $date)
            ->first();

        if (!$summary) {
            return [
                'tenant_id' => $tenant->id,
                'tenant_name' => $tenant->name,
                'summary_date' => $date,
                'period_type' => $periodType,
                'income_basis' => $incomeBasis,
                'gross_revenue' => 0.00,
                'total_purchase' => 0.00,
                'total_deduction' => 0.00,
                'net_tenant_income' => 0.00,
                'target_realization' => $targetRealization,
                'target_amount' => $targetAmount,
                'achievement_percentage' => $eval['achievement_percentage'],
                'performance_label' => $eval['performance_label'],
                'transaction_count' => 0,
                'items_sold' => 0,
            ];
        }

        // Potongan operasional tetap menggunakan performa harian/periode yang dievaluasi
        $totalDeductions =$this->deductionService->applyDeductionsForTenant(
            $tenantId,$date,
            (float) $summary->total_purchase,$eval['performance_label']
        );

        $netIncome = max(0.00, (float) $summary->total_purchase -$totalDeductions);

        // Update record summary harian tanpa mengubah logika closing
        $summary->update([
            'target_amount_snap' => $targetAmount,
            'achievement_percentage' => $eval['achievement_percentage'],
            'performance_label' => $eval['performance_label'],
            'deduction' => $totalDeductions,
            'tenant_income' => $netIncome,
        ]);

        return [
            'tenant_id' => $tenant->id,
            'tenant_name' => $tenant->name,
            'summary_date' => $date,
            'period_type' => $periodType,
            'income_basis' => $incomeBasis,
            'gross_revenue' => (float) $summary->gross_revenue,
            'total_purchase' => (float) $summary->total_purchase,
            'total_deduction' => $totalDeductions,
            'net_tenant_income' => $netIncome,
            'target_realization' => $targetRealization,
            'target_amount' => $targetAmount,
            'achievement_percentage' => $eval['achievement_percentage'],
            'performance_label' => $eval['performance_label'],
            'transaction_count' => (int) $summary->transaction_count,
            'items_sold' => (int) $summary->items_sold,
        ];
    }

    /**
     * Mengambil ranking tenant untuk Admin dengan tie-break rule.
     */
    public function getTenantRankingForAdmin(string $date, string$sortBy = 'income'): array
    {
        $tenants = Tenant::where('is_active', true)->get();$rankingData = [];

        foreach ($tenants as$tenant) {
            $rankingData[] =$this->getPerformanceForTenant($tenant->id,$date);
        }

        usort($rankingData, function ($a, $b) use ($sortBy) {
            $valA = ($sortBy === 'omset') ? $a['gross_revenue'] :$a['net_tenant_income'];
            $valB = ($sortBy === 'omset') ? $b['gross_revenue'] :$b['net_tenant_income'];

            if ($valA ==$valB) {
                if ($a['gross_revenue'] ==$b['gross_revenue']) {
                    return strcmp($a['tenant_name'],$b['tenant_name']);
                }
                return ($a['gross_revenue'] >$b['gross_revenue']) ? -1 : 1;
            }
            return ($valA >$valB) ? -1 : 1;
        });

        return $rankingData;
    }

    /**
     * Menghitung akumulasi realisasi target sesuai period_type (DAILY, WEEKLY, MONTHLY, CUSTOM).
     */
    private function calculateTargetRealization(int $tenantId, string $date, ?TenantTarget $target): float
    {
        if (!$target) {
            return 0.00;
        }

        $carbonDate = Carbon::parse($date);
        $startDate = match ($target->period_type) {
            'WEEKLY' => $carbonDate->copy()->startOfWeek()->toDateString(),
            'MONTHLY' => $carbonDate->copy()->startOfMonth()->toDateString(),
            'CUSTOM' => $target->valid_from ? $target->valid_from->toDateString() :$date,
            default => $date, // DAILY
        };

        // Jangan menghitung transaksi sebelum tanggal berlaku target (valid_from)
        if ($target->valid_from && $target->valid_from->toDateString() >$startDate) {
            $startDate =$target->valid_from->toDateString();
        }

        $column = ($target->income_basis === 'GROSS_REVENUE') ? 'gross_revenue' : 'total_purchase';

        return (float) TenantDailySummary::where('tenant_id', $tenantId)
            ->whereBetween('summary_date', [$startDate,$date])
            ->sum($column);
    }

    private function getActiveTarget(int $tenantId, string$date): ?TenantTarget
    {
        return TenantTarget::where('tenant_id', $tenantId)
            ->where('valid_from', '<=', $date)
            ->where(function ($q) use ($date) {
                $q->whereNull('valid_to')->orWhere('valid_to', '>=',$date);
            })
            ->orderByDesc('valid_from')
            ->orderByDesc('id')
            ->first();
    }
}