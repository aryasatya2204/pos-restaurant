<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('deduction_rules', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tenant_id')->nullable()->constrained('tenants')->onDelete('cascade'); // NULL = Global[cite: 16]
            $table->string('code');
            $table->string('name');
            $table->enum('type', ['PERCENTAGE', 'FIXED']);
            $table->enum('basis', ['TENANT_SHARE', 'REMAINING']);
            $table->decimal('value', 15, 2);
            $table->enum('apply_when', ['ALWAYS', 'TARGET_MET', 'TARGET_NOT_MET'])->default('ALWAYS');
            $table->enum('period', ['DAILY', 'MONTHLY'])->default('DAILY');
            $table->integer('sequence')->default(1);
            $table->date('valid_from');
            $table->date('valid_to')->nullable();
            $table->boolean('is_active')->default(true);
            $table->foreignId('approved_by')->nullable()->constrained('users');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('deduction_rules');
    }
};