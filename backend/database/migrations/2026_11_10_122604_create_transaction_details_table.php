<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('transaction_details', function (Blueprint $table) {
            $table->id();
            $table->foreignId('transaction_id')->constrained('transactions')->onDelete('cascade');
            $table->foreignId('product_id')->constrained('products');
            $table->foreignId('tenant_id')->constrained('tenants');

            // Snapshot data historis[cite: 13, 15]
            $table->string('product_name_snap');
            $table->decimal('unit_price_snap', 15, 2);
            $table->decimal('hpp_snap', 15, 2)->default(0.00);
            $table->decimal('tenant_share_rate_snap', 5, 4);
            $table->integer('quantity');
            $table->decimal('subtotal', 15, 2);
            $table->decimal('tenant_share_amount', 15, 2);
            $table->decimal('restaurant_share_amount', 15, 2);
            $table->timestamps();

            // Constraint komposit mencegah penautan tenant yang salah[cite: 17]
            $table->foreign(['product_id', 'tenant_id'])->references(['id', 'tenant_id'])->on('products');
            
            // Indeks performa query[cite: 17]
            $table->index(['tenant_id', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('transaction_details');
    }
};