<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Withdrawal extends Model
{
    use HasFactory;

    protected $fillable = [
        'tenant_id',
        'amount',
        'status',
        'idempotency_key',
        'destination_info',
        'payment_reference',
    ];

    protected $casts = [
        'amount' => 'decimal:2',
    ];

    protected $appends = [
        'bank_account',
        'rejection_reason',
    ];

    public function getBankAccountAttribute(): ?string
    {
        return $this->destination_info;
    }

    public function getRejectionReasonAttribute(): ?string
    {
        if ($this->status !== 'REJECTED') {
            return null;
        }

        $rejectedApproval = $this->relationLoaded('approvals')
            ? $this->approvals->where('decision', 'REJECTED')->sortByDesc('id')->first()
            : $this->approvals()->where('decision', 'REJECTED')->latest('id')->first();

        return $rejectedApproval?->reason;
    }

    public function tenant(): BelongsTo
    {
        return $this->belongsTo(Tenant::class);
    }

    public function approvals(): HasMany
    {
        return $this->hasMany(WithdrawalApproval::class);
    }
}