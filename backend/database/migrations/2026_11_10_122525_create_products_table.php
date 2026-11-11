<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('products', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tenant_id')->constrained('tenants')->onDelete('cascade');
            $table->string('name');
            $table->decimal('price', 15, 2);
            $table->decimal('hpp', 15, 2)->default(0.00); // Informasi internal[cite: 13, 39]
            $table->boolean('is_active')->default(true);
            $table->timestamps();
            $table->softDeletes();

            // Constraint unik komposit agar detail transaksi presisi per tenant[cite: 17]
            $table->unique(['id', 'tenant_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('products');
    }
};