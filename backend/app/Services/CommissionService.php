<?php

namespace App\Services;

use App\Models\TenantCommissionScheme;
use App\Services\AuditLogService;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\Auth;

class CommissionService
{
    public function getSchemes(): Collection
    {
        return TenantCommissionScheme::with('tenant')->orderBy('tenant_id')->get();
    }

    public function createScheme(array $data): TenantCommissionScheme
    {
        $scheme = TenantCommissionScheme::create([
            'tenant_id' => $data['tenant_id'],
            'tenant_share_rate' => $data['tenant_share_rate'],
            'valid_from' => $data['valid_from'],
            'valid_to' => $data['valid_to'] ?? null,
            'approved_by' => Auth::guard('api')->id(),
        ]);

        AuditLogService::log(
            action: 'CREATE_COMMISSION_SCHEME',
            entityType: 'TenantCommissionScheme',
            entityId: $scheme->id,
            newValue: $scheme->toArray()
        );

        return $scheme;
    }
}