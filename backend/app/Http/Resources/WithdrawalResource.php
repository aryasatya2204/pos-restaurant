<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class WithdrawalResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'tenant_id' => $this->tenant_id,
            'tenant_name' => $this->tenant ? $this->tenant->name : null,
            'amount' => (float) $this->amount,
            'status' => $this->status, // PENDING, APPROVED, REJECTED, COMPLETED
            'destination_info' => $this->destination_info,
            'bank_account' => $this->destination_info,
            'payment_reference' => $this->payment_reference,
            'rejection_reason' => $this->rejection_reason,
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}