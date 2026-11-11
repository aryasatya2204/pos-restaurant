<?php

namespace App\Services;

use App\Models\Tenant;
use App\Models\TenantBalance;
use App\Services\AuditLogService;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;

class TenantService
{
    public function getAllTenants(): Collection
    {
        return Tenant::orderBy('name', 'asc')->get();
    }

    public function getTenantDetail(int $id): Tenant
    {
        /** @var Tenant */
        return Tenant::with(['products', 'users'])->findOrFail($id);
    }

    public function createTenant(array $data): Tenant
    {
        return DB::transaction(function () use ($data) {
            $tenant = Tenant::create([
                'name' => $data['name'],
                'is_active' => $data['is_active'] ?? true,
            ]);

            TenantBalance::create([
                'tenant_id' => $tenant->id,
                'available_balance' => 0.00,
                'held_balance' => 0.00,
            ]);

            AuditLogService::log(
                action: 'CREATE_TENANT',
                entityType: 'Tenant',
                entityId: $tenant->id,
                newValue: $tenant->toArray()
            );

            return $tenant;
        });
    }

    public function updateTenant(int $id, array $data): Tenant
    {
        /** @var Tenant $tenant */
        $tenant = Tenant::findOrFail($id);
        $oldValue = $tenant->toArray();

        $tenant->update($data);

        AuditLogService::log(
            action: 'UPDATE_TENANT',
            entityType: 'Tenant',
            entityId: $tenant->id,
            oldValue: $oldValue,
            newValue: $tenant->toArray()
        );

        return $tenant;
    }
}