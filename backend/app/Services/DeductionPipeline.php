<?php

namespace App\Services;

class DeductionPipeline
{
    /**
     * Kalkulasi nilai potongan tunggal berdasarkan tipe dan basis[cite: 24, 25].
     * 
     * @param string $type PERCENTAGE atau FIXED
     * @param float $value Nilai persentase (misal 5 untuk 5%) atau nominal fixed
     * @param float $basisAmount Nominal acuan dasar potongan (Hak Tenant / Remaining)
     * @return float Nominal potongan yang dihitung
     */
    public function calculateDeduction(string $type, float $value, float $basisAmount): float
    {
        if ($basisAmount <= 0) {
            return 0.00;
        }

        if ($type === 'PERCENTAGE') {
            return round($basisAmount * ($value / 100), 2);
        }

        return round(min($value, $basisAmount), 2);
    }
}