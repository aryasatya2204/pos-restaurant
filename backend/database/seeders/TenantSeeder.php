<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class TenantSeeder extends Seeder
{
    public function run(): void
    {
        DB::table('tenants')->insertOrIgnore([
            ['id' => 1, 'name' => 'Dapur Utama', 'is_active' => true, 'created_at' => now(), 'updated_at' => now()],
            ['id' => 2, 'name' => 'Kopi Nusantara', 'is_active' => true, 'created_at' => now(), 'updated_at' => now()],
            ['id' => 3, 'name' => 'Ayam Penyet Express', 'is_active' => true, 'created_at' => now(), 'updated_at' => now()],
        ]);

        // Buat record saldo awal untuk tenant
        foreach ([1, 2, 3] as $tenantId) {
            DB::table('tenant_balances')->insertOrIgnore([
                'tenant_id' => $tenantId,
                'available_balance' => 0.00,
                'held_balance' => 0.00,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }
    }
}