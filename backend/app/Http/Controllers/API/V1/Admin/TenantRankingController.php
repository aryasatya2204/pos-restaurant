<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\TenantPerformanceResource;
use App\Services\TenantPerformanceService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class TenantRankingController extends Controller
{
    public function __construct(
        protected TenantPerformanceService $performanceService
    ) {}

    public function index(Request $request): JsonResponse
    {
        $date = $request->query('date', now()->toDateString());
        $sortBy = $request->query('sort', 'income'); // 'income' atau 'omset'

        $ranking = $this->performanceService->getTenantRankingForAdmin($date, $sortBy);

        return response()->json([
            'data' => TenantPerformanceResource::collection($ranking)
        ], 200);
    }
}