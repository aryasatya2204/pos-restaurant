<?php

namespace App\Services;

class PerformanceEvaluator
{
    /**
     * Evaluasi achievement % dan label performa harian.
     * 
     * @param float $income Realisasi pencapaian (misal hak tenant/total_purchase)
     * @param float $targetTarget Nilai target acuan
     * @param float $greenMinPct Threshold batas bawah Hijau (default 100%)
     * @param float $yellowMinPct Threshold batas bawah Kuning (default 75%)
     * @return array [achievement_percentage, performance_label]
     */
    public function evaluate(float $income, float $targetTarget, float $greenMinPct = 100.00, float $yellowMinPct = 75.00): array
    {
        // Zero-Division Guard
        if ($targetTarget <= 0) {
            return [
                'achievement_percentage' => 0.00,
                'performance_label' => 'NONE',
            ];
        }

        $achievementPercentage = round(($income / $targetTarget) * 100, 2);
        $label = 'MERAH';

        if ($achievementPercentage >= $greenMinPct) {
            $label = 'HIJAU';
        } elseif ($achievementPercentage >= $yellowMinPct) {
            $label = 'KUNING';
        }

        return [
            'achievement_percentage' => $achievementPercentage,
            'performance_label' => $label,
        ];
    }
}