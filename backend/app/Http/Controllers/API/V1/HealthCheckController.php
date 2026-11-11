<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Exception;

class HealthCheckController extends Controller
{
    public function check(): JsonResponse
    {
        $dbStatus = 'DISCONNECTED';
        $dbResponseTimeMs = null;

        $startTime = microtime(true);
        try {
            DB::connection()->getPdo();
            $dbResponseTimeMs = round((microtime(true) - $startTime) * 1000, 2);
            $dbStatus = 'CONNECTED';
        } catch (Exception $e) {
            $dbStatus = 'ERROR: ' . $e->getMessage();
        }

        $isHealthy = ($dbStatus === 'CONNECTED');

        return response()->json([
            'status' => $isHealthy ? 'UP' : 'DOWN',
            'timestamp' => now()->toIso8601String(),
            'environment' => config('app.env'),
            'checks' => [
                'database' => [
                    'status' => $dbStatus,
                    'latency_ms' => $dbResponseTimeMs,
                ],
                'storage' => [
                    'writable' => is_writable(storage_path()),
                ],
            ]
        ], $isHealthy ? 200 : 503);
    }
}