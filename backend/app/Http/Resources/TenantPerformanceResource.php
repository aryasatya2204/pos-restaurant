<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class TenantPerformanceResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'tenant_id' => $this['tenant_id'],
            'tenant_name' => $this['tenant_name'],
            'summary_date' => $this['summary_date'],
            'period_type' => $this['period_type'] ?? 'DAILY',
            'income_basis' => $this['income_basis'] ?? 'TENANT_SHARE',
            'gross_revenue' => (float) $this['gross_revenue'], // Omset Harian
            'total_purchase' => (float) $this['total_purchase'], // Hak Tenant Harian
            'total_deduction' => (float) $this['total_deduction'], // Potongan Tambahan
            'net_tenant_income' => (float) $this['net_tenant_income'], // Penghasilan Bersih
            'target_realization' => (float) ($this['target_realization'] ?? $this['total_purchase']),
            'target_amount' => (float) $this['target_amount'],
            'achievement_percentage' => (float) $this['achievement_percentage'],
            'performance_label' => $this['performance_label'],
            'transaction_count' => (int) $this['transaction_count'],
            'items_sold' => (int) $this['items_sold'],
        ];
    }
}