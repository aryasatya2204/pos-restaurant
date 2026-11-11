<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreCommissionSchemeRequest;
use App\Http\Resources\CommissionSchemeResource;
use App\Services\CommissionService;
use Illuminate\Http\JsonResponse;

class CommissionSchemeController extends Controller
{
    public function __construct(
        protected CommissionService $commissionService
    ) {}

    public function index(): JsonResponse
    {
        $schemes = $this->commissionService->getSchemes();
        return response()->json([
            'data' => CommissionSchemeResource::collection($schemes)
        ], 200);
    }

    public function store(StoreCommissionSchemeRequest $request): JsonResponse
    {
        $scheme = $this->commissionService->createScheme($request->validated());
        return response()->json([
            'data' => new CommissionSchemeResource($scheme)
        ], 201);
    }
}