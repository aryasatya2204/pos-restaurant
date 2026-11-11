<?php

namespace App\Console\Commands;

use App\Services\DailyClosingService;
use Illuminate\Console\Command;

class RunDailyClosing extends Command
{
    protected $signature = 'pos:daily-closing {date? : Tanggal closing format YYYY-MM-DD}';
    protected $description = 'Jalankan closing harian dan transfer net income ke saldo tersedia tenant';

    public function handle(DailyClosingService $dailyClosingService): int
    {
        $date = $this->argument('date');
        $this->info("Memulai proses closing harian" . ($date ? " untuk tanggal: {$date}" : " (H-1)"). "...");

        $result = $dailyClosingService->executeDailyClosing($date);

        $this->info("Closing harian selesai!");
        $this->line("Tanggal       : {$result['summary_date']}");
        $this->line("Tenant Diproses: {$result['processed_tenants']}");
        $this->line("Total Transfer : Rp " . number_format($result['total_amount_transferred'], 2, ',', '.'));

        return Command::SUCCESS;
    }
}