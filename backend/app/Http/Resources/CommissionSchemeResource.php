<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CommissionSchemeResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'tenant_id' => $this->tenant_id,
            'tenant_name' => $this->tenant ? $this->tenant->name : null,
            'tenant_share_rate' => (float) $this->tenant_share_rate,
            'restaurant_share_rate' => (float) round(1 - $this->tenant_share_rate, 4),
            'valid_from' => $this->valid_from?->toDateString(),
            'valid_to' => $this->valid_to?->toDateString(),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}