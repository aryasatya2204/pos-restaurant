<?php

namespace App\Services;

class RevenueSplitCalculator
{
    /**
     * Hitung pembagian hak tenant dan pendapatan restoran per baris detail.
     * 
     * @param float $unitPrice Harga unit produk di DB
     * @param int $quantity Jumlah barang dibeli
     * @param float $tenantShareRate Rate komisi tenant (contoh: 0.7000 untuk 70%)
     * @return array [subtotal, tenant_share_amount, restaurant_share_amount]
     */
    public function calculateLineItem(float $unitPrice, int $quantity, float $tenantShareRate): array
    {
        // 1. Subtotal = harga * qty
        $subtotal = round($unitPrice * $quantity, 2);

        // 2. Hak Tenant = round half up ke Rupiah terdekat
        $tenantShareAmount = round($subtotal * $tenantShareRate, 2);

        // 3. Pendapatan Restoran = sisa dari subtotal dikurangi hak tenant
        $restaurantShareAmount = round($subtotal - $tenantShareAmount, 2);

        return [
            'subtotal' => $subtotal,
            'tenant_share_amount' => $tenantShareAmount,
            'restaurant_share_amount' => $restaurantShareAmount,
        ];
    }
}