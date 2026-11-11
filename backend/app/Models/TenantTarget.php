<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TenantTarget extends Model
{
    use HasFactory;

    protected $fillable = [
        'tenant_id',
        'period_type',
        'target_amount',
        'income_basis',
        'green_min_pct',
        'yellow_min_pct',
        'valid_from',
        'valid_to',
    ];

    protected $casts = [
        'target_amount' => 'decimal:2',
        'green_min_pct' => 'decimal:2',
        'yellow_min_pct' => 'decimal:2',
        'valid_from' => 'date',
        'valid_to' => 'date',
    ];

    public function tenant(): BelongsTo
    {
        return $this->belongsTo(Tenant::class);
    }
}