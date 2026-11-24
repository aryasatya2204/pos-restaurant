<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class TransactionResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'transaction_no' => $this->transaction_no,
            'transaction_date' => $this->transaction_date?->toIso8601String(),
            'cashier_name' => $this->cashier ? $this->cashier->name : null,
            'table_number' => $this->table_number,                     
            'customer_name' => $this->customer_name,                 
            'total_amount' => (float) $this->total_amount,
            'status' => $this->status,
            'payment_status' => $this->payment_status ?? 'PAID',       
            'payment' => $this->payment ? [
                'method' => $this->payment->method,
                'amount' => (float) $this->payment->amount,
                'amount_received' => $this->payment->amount_received ? (float) $this->payment->amount_received : null,
                'change_amount' => $this->payment->change_amount ? (float) $this->payment->change_amount : null,
            ] : null,
            'details' => TransactionDetailResource::collection($this->whenLoaded('details')),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}