<?php

namespace App\Services;

use App\Models\DeductionRule;
use App\Models\Deduction;
use App\Models\RestaurantRevenue;
use App\Services\DeductionPipeline;
use App\Services\AuditLogService;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\Auth;

class DeductionService
{
    public function __construct(
        protected DeductionPipeline $pipeline
    ) {}

    public function getRules(): Collection
    {
        return DeductionRule::with('tenant')->orderBy('sequence')->get();
    }

    public function createRule(array $data): DeductionRule
    {
        $rule = DeductionRule::create([
            'tenant_id' => $data['tenant_id'] ?? null,
            'code' => $data['code'],
            'name' => $data['name'],
            'type' => $data['type'],
            'basis' => $data['basis'],
            'value' => $data['value'],
            'apply_when' => $data['apply_when'],
            'period' => $data['period'],
            'sequence' => $data['sequence'] ?? 1,
            'valid_from' => $data['valid_from'],
            'valid_to' => $data['valid_to'] ?? null,
            'is_active' => $data['is_active'] ?? true,
            'approved_by' => Auth::guard('api')->id(),
        ]);

        AuditLogService::log(
            action: 'CREATE_DEDUCTION_RULE',
            entityType: 'DeductionRule',
            entityId: $rule->id,
            newValue: $rule->toArray()
        );

        return $rule;
    }

    /**
     * Memproses potongan Tahap B secara berurutan untuk tenant dan tanggal tertentu.
     */
    public function applyDeductionsForTenant(int $tenantId, string $date, float $totalPurchase, string $performanceLabel): float
    {
        // Hapus potongan terapan lama pada tanggal tersebut jika dire kalkulasi
        Deduction::where('tenant_id', $tenantId)->where('period_date', $date)->delete();

        $rules = DeductionRule::where('is_active', true)
            ->where(function ($q) use ($tenantId) {
                $q->whereNull('tenant_id')->orWhere('tenant_id', $tenantId);
            })
            ->where('valid_from', '<=', $date)
            ->where(function ($q) use ($date) {
                $q->whereNull('valid_to')->orWhere('valid_to', '>=', $date);
            })
            ->orderBy('sequence', 'asc')
            ->get();

        $totalDeductions = 0.00;
        $remainingShare = $totalPurchase;

        foreach ($rules as $rule) {
            // Evaluasi kondisi eksekusi potongan
            if ($rule->apply_when === 'TARGET_MET' && $performanceLabel !== 'HIJAU') {
                continue;
            }
            if ($rule->apply_when === 'TARGET_NOT_MET' && $performanceLabel === 'HIJAU') {
                continue;
            }

            $basisAmount = ($rule->basis === 'TENANT_SHARE') ? $totalPurchase : $remainingShare;
            $deductionAmount = $this->pipeline->calculateDeduction($rule->type, (float)$rule->value, $basisAmount);

            if ($deductionAmount > 0) {
                $totalDeductions += $deductionAmount;
                $remainingShare = max(0.00, $remainingShare - $deductionAmount);

                // Simpan potongan terapan beserta JSON snapshot aturan
                Deduction::create([
                    'tenant_id' => $tenantId,
                    'deduction_rule_id' => $rule->id,
                    'basis_amount' => $basisAmount,
                    'applied_value' => $rule->value,
                    'deduction_amount' => $deductionAmount,
                    'rule_snapshot' => $rule->toArray(),
                    'period_date' => $date,
                ]);

                // Catat ke ledger pendapatan restoran dari komponen potongan
                RestaurantRevenue::create([
                    'source_type' => 'DEDUCTION',
                    'amount' => $deductionAmount,
                ]);
            }
        }

        return round($totalDeductions, 2);
    }
}