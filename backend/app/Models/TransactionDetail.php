<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TransactionDetail extends Model
{
    use HasFactory;

    protected $fillable = [
        'transaction_id',
        'product_id',
        'tenant_id',
        'product_name_snap',
        'unit_price_snap',
        'hpp_snap',
        'tenant_share_rate_snap',
        'quantity',
        'order_type',
        'delivery_status',
        'subtotal',
        'tenant_share_amount',
        'restaurant_share_amount',
    ];

    protected $casts = [
        'unit_price_snap' => 'decimal:2',
        'hpp_snap' => 'decimal:2',
        'tenant_share_rate_snap' => 'decimal:4',
        'subtotal' => 'decimal:2',
        'tenant_share_amount' => 'decimal:2',
        'restaurant_share_amount' => 'decimal:2',
        'quantity' => 'integer',
    ];

    public function transaction(): BelongsTo
    {
        return $this->belongsTo(Transaction::class);
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }

    public function tenant(): BelongsTo
    {
        return $this->belongsTo(Tenant::class);
    }
}