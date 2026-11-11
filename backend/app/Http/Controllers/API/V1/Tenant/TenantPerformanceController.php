<?php

namespace App\Http\Controllers\Api\V1\Tenant;

use App\Http\Controllers\Controller;
use App\Http\Resources\TenantPerformanceResource;
use App\Services\TenantPerformanceService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class TenantPerformanceController extends Controller
{
    public function __construct(
        protected TenantPerformanceService $performanceService
    ) {}

    public function show(Request $request): JsonResponse
    {
        // tenant_id dijamin oleh Middleware EnsureTenantScope 
        $tenantId = (int) $request->input('tenant_id');
        $date = $request->query('date', now()->toDateString());

        $performance = $this->performanceService->getPerformanceForTenant($tenantId, $date);

        return response()->json([
            'data' => new TenantPerformanceResource($performance)
        ], 200);
    }
}