<?php

namespace App\Services;

use App\Models\TenantBalanceLedger;

class LedgerService
{
    /**
     * Pencatatan mutasi saldo append-only.
     */
    public function record(
        int $tenantId,
        string $entryType,
        float $amount,
        float $balanceAfter,
        ?string $referenceType = null,
        ?int $referenceId = null
    ): TenantBalanceLedger {
        return TenantBalanceLedger::create([
            'tenant_id' => $tenantId,
            'entry_type' => $entryType,
            'amount' => $amount,
            'balance_after' => $balanceAfter,
            'reference_type' => $referenceType,
            'reference_id' => $referenceId,
        ]);
    }
}