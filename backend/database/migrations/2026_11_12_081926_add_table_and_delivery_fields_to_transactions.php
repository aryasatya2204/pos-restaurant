<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('transactions', function (Blueprint $table) {
            $table->string('table_number', 50)->nullable()->after('cashier_id')->index();
            $table->string('customer_name', 100)->nullable()->after('table_number');
            $table->string('payment_status', 20)->default('PAID')->after('status')->index(); // UNPAID | PAID
        });

        Schema::table('transaction_details', function (Blueprint $table) {
            $table->string('order_type', 20)->default('DINE_IN')->after('quantity'); // DINE_IN | TAKEAWAY
            $table->string('delivery_status', 20)->default('PENDING')->after('order_type')->index(); // PENDING | DELIVERED
        });
    }

    public function down(): void
    {
        Schema::table('transactions', function (Blueprint $table) {
            $table->dropColumn(['table_number', 'customer_name', 'payment_status']);
        });

        Schema::table('transaction_details', function (Blueprint $table) {
            $table->dropColumn(['order_type', 'delivery_status']);
        });
    }
};