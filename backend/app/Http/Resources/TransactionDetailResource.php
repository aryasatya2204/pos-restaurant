<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class TransactionDetailResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'product_id' => $this->product_id,
            'tenant_id' => $this->tenant_id,
            'tenant_name' => $this->tenant ? $this->tenant->name : null,
            'product_name' => $this->product_name_snap,
            'unit_price' => (float) $this->unit_price_snap,
            'quantity' => (int) $this->quantity,
            'order_type' => $this->order_type ?? 'DINE_IN',         
            'delivery_status' => $this->delivery_status ?? 'PENDING', 
            'subtotal' => (float) $this->subtotal,
            
            // Hak tenant & restoran hanya ditampilkan untuk Admin/Kasir atau jika sesuai tenant_id
            'tenant_share_amount' => (float) $this->tenant_share_amount,
            'restaurant_share_amount' => (float) $this->restaurant_share_amount,
        ];
    }
}