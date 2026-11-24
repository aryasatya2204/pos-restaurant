<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // Urutan tabel wajib mengikuti relasi Foreign Key (induk terlebih dahulu)
        $tables = [
            'roles' => '01_roles.csv',
            'tenants' => '02_tenants.csv',
            'users' => '03_users.csv',
            'products' => '04_products.csv',
            'tenant_commission_schemes' => '05_tenant_commission_schemes.csv',
            'tenant_targets' => '06_tenant_targets.csv',
            // Tambahkan file CSV berikutnya di sini sesuai urutan tabel Anda
        ];

        foreach ($tables as $table => $filename) {
            $path = database_path("seeders/csv/{$filename}");
            if (!file_exists($path)) {
                $this->command->warn("File dilewati (tidak ditemukan): {$filename}");
                continue;
            }

            $rows = $this->parseCsv($path);
            if (empty($rows)) {
                continue;
            }

            // Pastikan password pada users ter-hash valid jika bukan hash bcrypt
            if ($table === 'users') {
                foreach ($rows as &$row) {
                    if (
                        !isset($row['password']) ||
                        str_contains($row['password'], '012345678') ||
                        !str_starts_with($row['password'], '$2y$')
                    ) {
                        $row['password'] = Hash::make('password123');
                    }
                }
                unset($row);
            }

            // Insert dalam potongan (chunk) agar aman untuk ribuan baris transaksi
            foreach (array_chunk($rows, 500) as $chunk) {
                DB::table($table)->insert($chunk);
            }

            // Sinkronisasi sequence auto-increment PostgreSQL
            if (DB::getDriverName() === 'pgsql' && isset($rows[0]['id'])) {
                DB::statement("SELECT setval(pg_get_serial_sequence('{$table}', 'id'), COALESCE((SELECT MAX(id) FROM {$table}), 1), true)");
            }

            $this->command->info("Berhasil import " . count($rows) . " baris ke tabel {$table}.");
        }
    }

    private function parseCsv(string $filepath): array
    {
        $handle = fopen($filepath, 'r');
        if ($handle === false) {
            return [];
        }

        // Bersihkan karakter BOM UTF-8 jika CSV diekspor dari Excel/Pandas
        $firstLine = fgets($handle);
        if ($firstLine === false) {
            fclose($handle);
            return [];
        }
        $firstLine = preg_replace('/^\xEF\xBB\xBF/', '', $firstLine);
        $headers = str_getcsv(trim($firstLine));

        $records = [];
        while (($data = fgetcsv($handle)) !== false) {
            if (count($data) !== count($headers)) {
                continue;
            }

            $row = [];
            foreach ($headers as $idx => $col) {
                $val = $data[$idx];
                // Ubah string kosong "" menjadi NULL agar kolom nullable (seperti valid_to / tenant_id) tidak error di PostgreSQL
                $row[$col] = ($val === '') ? null : $val;
            }
            $records[] = $row;
        }

        fclose($handle);
        return $records;
    }
}