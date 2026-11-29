<?php

namespace App\Services;

use App\Models\Role;
use App\Models\Tenant;
use App\Models\TenantBalance;
use App\Models\TenantCommissionScheme;
use App\Models\User;
use App\Services\AuditLogService;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class TenantService
{
    public function getAllTenants(): Collection
    {
        return Tenant::with('users')->orderBy('name', 'asc')->get();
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

            $tenantRole = Role::where('name', 'TENANT')->firstOrFail();

            $user = User::create([
                'name' => $data['name'],
                'email' => $data['email'],
                'password' => Hash::make($data['password']),
                'role_id' => $tenantRole->id,
                'tenant_id' => $tenant->id,
            ]);

            if (!empty($data['commission'])) {
                $tenantRate = (float) ($data['commission']['tenant_share_rate'] ?? 0.60);

                TenantCommissionScheme::create([
                    'tenant_id' => $tenant->id,
                    'tenant_share_rate' => $tenantRate,
                    'valid_from' => $data['commission']['valid_from'] ?? now()->toDateString(),
                    'valid_to' => null,
                    'approved_by' => auth('api')->id(),
                ]);
            }

            AuditLogService::log(
                action: 'CREATE_TENANT',
                entityType: 'Tenant',
                entityId: $tenant->id,
                newValue: [
                    'name' => $tenant->name,
                    'email' => $user->email,
                    'is_active' => $tenant->is_active,
                ]
            );

            return $tenant->load('users');
        });
    }

    public function updateTenant(int $id, array $data): Tenant
    {
        return DB::transaction(function () use ($id, $data) {
            /** @var Tenant $tenant */
            $tenant = Tenant::with('users')->findOrFail($id);
            $oldUser = $tenant->users->first();
            $oldValue = [
                'name' => $tenant->name,
                'email' => $oldUser?->email,
                'is_active' => $tenant->is_active,
            ];

            $tenant->update([
                'name' => $data['name'] ?? $tenant->name,
                'is_active' => $data['is_active'] ?? $tenant->is_active,
            ]);

            if ($oldUser) {
                $userUpdates = [
                    'name' => $data['name'] ?? $oldUser->name,
                ];
                if (!empty($data['email'])) {
                    $userUpdates['email'] = $data['email'];
                }
                if (!empty($data['password'])) {
                    $userUpdates['password'] = Hash::make($data['password']);
                }
                $oldUser->update($userUpdates);
            } elseif (!empty($data['email']) && !empty($data['password'])) {
                $tenantRole = Role::where('name', 'TENANT')->firstOrFail();
                User::create([
                    'name' => $tenant->name,
                    'email' => $data['email'],
                    'password' => Hash::make($data['password']),
                    'role_id' => $tenantRole->id,
                    'tenant_id' => $tenant->id,
                ]);
            }

            $freshTenant = $tenant->fresh(['users']);

            AuditLogService::log(
                action: 'UPDATE_TENANT',
                entityType: 'Tenant',
                entityId: $tenant->id,
                oldValue: $oldValue,
                newValue: [
                    'name' => $freshTenant->name,
                    'email' => $freshTenant->users->first()?->email,
                    'is_active' => $freshTenant->is_active,
                ]
            );

            return $freshTenant;
        });
    }
}