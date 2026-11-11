<?php

namespace App\Http\Controllers\Api\V1\Tenant;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreWithdrawalRequest;
use App\Http\Resources\WithdrawalResource;
use App\Services\WithdrawalService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class TenantWithdrawalController extends Controller
{
    public function __construct(
        protected WithdrawalService $withdrawalService
    ) {}

    public function index(Request $request): JsonResponse
    {
        $tenantId = (int) $request->input('tenant_id');
        $withdrawals = $this->withdrawalService->getWithdrawalsForTenant($tenantId);

        return response()->json([
            'data' => WithdrawalResource::collection($withdrawals)
        ], 200);
    }

    public function store(StoreWithdrawalRequest $request): JsonResponse
    {
        $tenantId = (int) $request->input('tenant_id');
        $idempotencyKey = $request->header('Idempotency-Key') ?? (string) Str::uuid();

        $withdrawal = $this->withdrawalService->requestWithdrawal(
            tenantId: $tenantId,
            idempotencyKey: $idempotencyKey,
            amount: (float) $request->input('amount'),
            destinationInfo: $request->input('destination_info')
        );

        return response()->json([
            'data' => new WithdrawalResource($withdrawal)
        ], 201);
    }
}