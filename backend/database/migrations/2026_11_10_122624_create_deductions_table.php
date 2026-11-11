<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('deductions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tenant_id')->constrained('tenants')->onDelete('cascade');
            $table->foreignId('deduction_rule_id')->constrained('deduction_rules');
            $table->decimal('basis_amount', 15, 2);
            $table->decimal('applied_value', 15, 2);
            $table->decimal('deduction_amount', 15, 2);
            $table->json('rule_snapshot'); // Snapshot aturan potongan
            $table->date('period_date');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('deductions');
    }
};