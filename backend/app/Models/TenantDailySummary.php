<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TenantDailySummary extends Model
{
    use HasFactory;

    protected $fillable = [
        'tenant_id',
        'summary_date',
        'gross_revenue',
        'total_purchase',
        'deduction',
        'tenant_income',
        'restaurant_revenue',
        'tenant_debt',
        'withdrawal_requested',
        'withdrawal_paid',
        'target_amount_snap',
        'achievement_percentage',
        'performance_label',
        'transaction_count',
        'items_sold',
        'status',
    ];

    protected $casts = [
        'summary_date' => 'date',
        'gross_revenue' => 'decimal:2',
        'total_purchase' => 'decimal:2',
        'deduction' => 'decimal:2',
        'tenant_income' => 'decimal:2',
        'restaurant_revenue' => 'decimal:2',
        'tenant_debt' => 'decimal:2',
        'withdrawal_requested' => 'decimal:2',
        'withdrawal_paid' => 'decimal:2',
        'target_amount_snap' => 'decimal:2',
        'achievement_percentage' => 'decimal:2',
        'transaction_count' => 'integer',
        'items_sold' => 'integer',
    ];

    public function tenant(): BelongsTo
    {
        return $this->belongsTo(Tenant::class);
    }
}