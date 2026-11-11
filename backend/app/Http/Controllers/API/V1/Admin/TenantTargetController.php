<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreTenantTargetRequest;
use App\Http\Resources\TenantTargetResource;
use App\Services\TenantPerformanceService;
use Illuminate\Http\JsonResponse;

class TenantTargetController extends Controller
{
    public function __construct(
        protected TenantPerformanceService $performanceService
    ) {}

    public function index(): JsonResponse
    {
        $targets = $this->performanceService->getTargets();
        return response()->json([
            'data' => TenantTargetResource::collection($targets)
        ], 200);
    }

    public function store(StoreTenantTargetRequest $request): JsonResponse
    {
        $target = $this->performanceService->createTarget($request->validated());
        return response()->json([
            'data' => new TenantTargetResource($target)
        ], 201);
    }
}