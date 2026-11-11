<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Deduction extends Model
{
    use HasFactory;

    protected $fillable = [
        'tenant_id',
        'deduction_rule_id',
        'basis_amount',
        'applied_value',
        'deduction_amount',
        'rule_snapshot',
        'period_date',
    ];

    protected $casts = [
        'basis_amount' => 'decimal:2',
        'applied_value' => 'decimal:2',
        'deduction_amount' => 'decimal:2',
        'rule_snapshot' => 'array',
        'period_date' => 'date',
    ];

    public function tenant(): BelongsTo
    {
        return $this->belongsTo(Tenant::class);
    }

    public function rule(): BelongsTo
    {
        return $this->belongsTo(DeductionRule::class, 'deduction_rule_id');
    }
}