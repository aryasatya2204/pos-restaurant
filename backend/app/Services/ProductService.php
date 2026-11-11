<?php

namespace App\Services;

use App\Models\Product;
use App\Services\AuditLogService;
use Illuminate\Database\Eloquent\Collection;

class ProductService
{
    /**
     * Mengambil seluruh produk aktif milik semua tenant untuk kasir.
     */
    public function getActiveProductsForCashier(): Collection
    {
        return Product::with('tenant')
            ->where('is_active', true)
            ->whereHas('tenant', function ($query) {
                $query->where('is_active', true);
            })
            ->orderBy('tenant_id')
            ->orderBy('name')
            ->get();
    }

    /**
     * Mengambil produk khusus milik tenant terotentikasi.
     */
    public function getTenantProducts(int $tenantId): Collection
    {
        return Product::where('tenant_id', $tenantId)
            ->orderBy('name')
            ->get();
    }

    public function createProduct(int $tenantId, array $data): Product
    {
        $product = Product::create([
            'tenant_id' => $tenantId,
            'name' => $data['name'],
            'price' => $data['price'],
            'hpp' => $data['hpp'] ?? 0.00,
            'is_active' => $data['is_active'] ?? true,
        ]);

        AuditLogService::log(
            action: 'CREATE_PRODUCT',
            entityType: 'Product',
            entityId: $product->id,
            newValue: $product->toArray()
        );

        return $product;
    }

    public function updateProduct(int $tenantId, int $productId, array $data): Product
    {
        /** @var Product $product */
        $product = Product::where('tenant_id', $tenantId)->findOrFail($productId);
        $oldValue = $product->toArray();

        $product->update($data);

        AuditLogService::log(
            action: 'UPDATE_PRODUCT',
            entityType: 'Product',
            entityId: $product->id,
            oldValue: $oldValue,
            newValue: $product->toArray()
        );

        return $product;
    }

    public function deleteProduct(int $tenantId, int $productId): void
    {
        /** @var Product $product */
        $product = Product::where('tenant_id', $tenantId)->findOrFail($productId);
        $oldValue = $product->toArray();

        $product->update(['is_active' => false]);
        $product->delete();

        AuditLogService::log(
            action: 'DELETE_PRODUCT',
            entityType: 'Product',
            entityId: $productId,
            oldValue: $oldValue,
            newValue: ['deleted_at' => now()]
        );
    }
}