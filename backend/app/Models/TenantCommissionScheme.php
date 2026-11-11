<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TenantCommissionScheme extends Model
{
    use HasFactory;

    protected $fillable = [
        'tenant_id',
        'tenant_share_rate',
        'valid_from',
        'valid_to',
        'approved_by',
    ];

    protected $casts = [
        'tenant_share_rate' => 'decimal:4',
        'valid_from' => 'date',
        'valid_to' => 'date',
    ];

    public function tenant(): BelongsTo
    {
        return $this->belongsTo(Tenant::class);
    }

    public function approver(): BelongsTo
    {
        return $this->belongsTo(User::class, 'approved_by');
    }
}