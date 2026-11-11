<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class TenantTargetResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'tenant_id' => $this->tenant_id,
            'tenant_name' => $this->tenant ? $this->tenant->name : null,
            'period_type' => $this->period_type,
            'target_amount' => (float) $this->target_amount,
            'income_basis' => $this->income_basis,
            'green_min_pct' => (float) $this->green_min_pct,
            'yellow_min_pct' => (float) $this->yellow_min_pct,
            'valid_from' => $this->valid_from?->toDateString(),
            'valid_to' => $this->valid_to?->toDateString(),
        ];
    }
}