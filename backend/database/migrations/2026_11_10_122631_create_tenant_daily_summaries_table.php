<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('tenant_daily_summaries', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tenant_id')->constrained('tenants')->onDelete('cascade');
            $table->date('summary_date');
            $table->decimal('gross_revenue', 15, 2)->default(0.00); // Total sales/omset[cite: 16, 41]
            $table->decimal('total_purchase', 15, 2)->default(0.00); // Hak tenant[cite: 16]
            $table->decimal('deduction', 15, 2)->default(0.00);
            $table->decimal('tenant_income', 15, 2)->default(0.00); // Net income[cite: 16]
            $table->decimal('restaurant_revenue', 15, 2)->default(0.00);
            $table->decimal('tenant_debt', 15, 2)->default(0.00); // Saldo negatif kumulatif[cite: 16]
            $table->decimal('withdrawal_requested', 15, 2)->default(0.00);
            $table->decimal('withdrawal_paid', 15, 2)->default(0.00);
            $table->decimal('target_amount_snap', 15, 2)->default(0.00);
            $table->decimal('achievement_percentage', 5, 2)->default(0.00);
            $table->enum('performance_label', ['HIJAU', 'KUNING', 'MERAH', 'NONE'])->default('NONE'); //[cite: 23]
            $table->integer('transaction_count')->default(0);
            $table->integer('items_sold')->default(0);
            $table->enum('status', ['OPEN', 'CLOSED'])->default('OPEN'); //[cite: 17]
            $table->timestamps();

            // Constraint Unik Harian Atomik[cite: 17, 22]
            $table->unique(['tenant_id', 'summary_date']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('tenant_daily_summaries');
    }
};