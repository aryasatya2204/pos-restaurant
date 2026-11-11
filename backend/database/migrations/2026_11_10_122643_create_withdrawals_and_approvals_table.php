<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('withdrawals', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tenant_id')->constrained('tenants')->onDelete('cascade');
            $table->decimal('amount', 15, 2);
            $table->enum('status', ['PENDING', 'APPROVED', 'REJECTED', 'COMPLETED'])->default('PENDING'); //[cite: 25, 41]
            $table->string('idempotency_key')->unique();
            $table->text('destination_info'); // Informasi rekening bank/tujuan[cite: 27]
            $table->string('payment_reference')->nullable(); // Disi oleh admin saat status COMPLETED[cite: 19, 27]
            $table->timestamps();

            $table->index(['tenant_id', 'status']); //[cite: 17]
        });

        Schema::create('withdrawal_approvals', function (Blueprint $table) {
            $table->id();
            $table->foreignId('withdrawal_id')->constrained('withdrawals')->onDelete('cascade');
            $table->foreignId('admin_id')->constrained('users');
            $table->enum('decision', ['APPROVED', 'REJECTED', 'COMPLETED']);
            $table->text('reason')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('withdrawal_approvals');
        Schema::dropIfExists('withdrawals');
    }
};