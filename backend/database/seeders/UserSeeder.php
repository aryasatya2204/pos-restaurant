<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use App\Models\User;

class UserSeeder extends Seeder
{
    public function run(): void
    {
        // Admin
        User::updateOrCreate(
            ['email' => 'admin@pos.com'],
            [
                'name' => 'Administrator POS',
                'password' => Hash::make('password123'),
                'role_id' => 1, // ADMIN
                'tenant_id' => null,
            ]
        );

        // Kasir
        User::updateOrCreate(
            ['email' => 'kasir@pos.com'],
            [
                'name' => 'Kasir Shift 1',
                'password' => Hash::make('password123'),
                'role_id' => 2, // KASIR
                'tenant_id' => null,
            ]
        );

        // Tenant 1
        User::updateOrCreate(
            ['email' => 'tenant1@pos.com'],
            [
                'name' => 'Owner Dapur Utama',
                'password' => Hash::make('password123'),
                'role_id' => 3, // TENANT
                'tenant_id' => 1,
            ]
        );
    }
}
