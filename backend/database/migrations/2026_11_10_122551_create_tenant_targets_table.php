<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('tenant_targets', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tenant_id')->constrained('tenants')->onDelete('cascade');
            $table->enum('period_type', ['DAILY', 'WEEKLY', 'MONTHLY', 'CUSTOM'])->default('DAILY');
            $table->decimal('target_amount', 15, 2);
            $table->string('income_basis')->default('TENANT_SHARE'); //[cite: 16, 39]
            $table->decimal('green_min_pct', 5, 2)->default(100.00); // Threshold hijau[cite: 23, 40]
            $table->decimal('yellow_min_pct', 5, 2)->default(75.00); // Threshold kuning[cite: 23, 40]
            $table->date('valid_from');
            $table->date('valid_to')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('tenant_targets');
    }
};