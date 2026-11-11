<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class RoleSeeder extends Seeder
{
    public function run(): void
    {
        DB::table('roles')->insertOrIgnore([
            ['id' => 1, 'name' => 'ADMIN', 'created_at' => now(), 'updated_at' => now()],
            ['id' => 2, 'name' => 'KASIR', 'created_at' => now(), 'updated_at' => now()],
            ['id' => 3, 'name' => 'TENANT', 'created_at' => now(), 'updated_at' => now()],
        ]);
    }
}