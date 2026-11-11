<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class TenantBalanceResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'tenant_id' => $this->tenant_id,
            'available_balance' => (float) $this->available_balance, // Saldo tersedia dari hari CLOSED
            'held_balance' => (float) $this->held_balance,           // Saldo yang sedang ditahan
            'total_balance' => (float) round($this->available_balance + $this->held_balance, 2),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}