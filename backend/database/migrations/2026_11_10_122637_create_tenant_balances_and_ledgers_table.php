<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('tenant_balances', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tenant_id')->unique()->constrained('tenants')->onDelete('cascade');
            $table->decimal('available_balance', 15, 2)->default(0.00);
            $table->decimal('held_balance', 15, 2)->default(0.00);
            $table->timestamps();
        });

        Schema::create('tenant_balance_ledgers', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tenant_id')->constrained('tenants')->onDelete('cascade');
            $table->string('entry_type'); // DAILY_INCOME, WITHDRAWAL_HOLD, WITHDRAWAL_RELEASE, WITHDRAWAL_PAID[cite: 26, 27]
            $table->decimal('amount', 15, 2);
            $table->decimal('balance_after', 15, 2);
            $table->string('reference_type')->nullable();
            $table->unsignedBigInteger('reference_id')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('tenant_balance_ledgers');
        Schema::dropIfExists('tenant_balances');
    }
};