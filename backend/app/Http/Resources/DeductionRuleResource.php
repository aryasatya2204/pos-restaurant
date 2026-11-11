<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class DeductionRuleResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'tenant_id' => $this->tenant_id,
            'tenant_name' => $this->tenant ? $this->tenant->name : 'GLOBAL',
            'code' => $this->code,
            'name' => $this->name,
            'type' => $this->type,
            'basis' => $this->basis,
            'value' => (float) $this->value,
            'apply_when' => $this->apply_when,
            'period' => $this->period,
            'sequence' => (int) $this->sequence,
            'valid_from' => $this->valid_from?->toDateString(),
            'valid_to' => $this->valid_to?->toDateString(),
            'is_active' => (bool) $this->is_active,
        ];
    }
}