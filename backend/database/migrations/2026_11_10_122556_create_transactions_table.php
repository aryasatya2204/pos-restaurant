<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('transactions', function (Blueprint $table) {
            $table->id();
            $table->string('transaction_no')->unique(); // Format: TRX-YYYYMMDD-NNNNNN[cite: 15, 41]
            $table->foreignId('cashier_id')->constrained('users');
            $table->dateTime('transaction_date')->index();
            $table->decimal('total_amount', 15, 2);
            $table->enum('status', ['COMPLETED'])->default('COMPLETED');
            $table->string('idempotency_key')->unique(); // Cegah transaksi ganda[cite: 15, 18, 22]
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('transactions');
    }
};