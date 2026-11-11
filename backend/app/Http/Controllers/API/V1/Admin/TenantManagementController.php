<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreTenantRequest;
use App\Http\Requests\Admin\UpdateTenantRequest;
use App\Http\Resources\TenantResource;
use App\Services\TenantService;
use Illuminate\Http\JsonResponse;

class TenantManagementController extends Controller
{
    public function __construct(
        protected TenantService $tenantService
    ) {}

    public function index(): JsonResponse
    {
        $tenants = $this->tenantService->getAllTenants();
        return response()->json([
            'data' => TenantResource::collection($tenants)
        ], 200);
    }

    public function store(StoreTenantRequest $request): JsonResponse
    {
        $tenant = $this->tenantService->createTenant($request->validated());
        return response()->json([
            'data' => new TenantResource($tenant)
        ], 201);
    }

    public function show(int $id): JsonResponse
    {
        $tenant = $this->tenantService->getTenantDetail($id);
        return response()->json([
            'data' => new TenantResource($tenant)
        ], 200);
    }

    public function update(UpdateTenantRequest $request, int $id): JsonResponse
    {
        $tenant = $this->tenantService->updateTenant($id, $request->validated());
        return response()->json([
            'data' => new TenantResource($tenant)
        ], 200);
    }
}