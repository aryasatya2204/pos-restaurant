<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');


// Run Daily Closing Job otomatis setiap jam 00:10 WIB
Schedule::command('pos:daily-closing')->dailyAt('00:10');

// Run Audit Rekonsiliasi Otomatis setiap jam 01:00 WIB
Schedule::command('pos:reconcile')->dailyAt('01:00');
