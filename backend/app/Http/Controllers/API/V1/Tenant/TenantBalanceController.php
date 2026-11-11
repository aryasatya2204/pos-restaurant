<?php

namespace App\Http\Controllers\Api\V1\Tenant;

use App\Http\Controllers\Controller;
use App\Http\Resources\TenantBalanceResource;
use App\Http\Resources\LedgerResource;
use App\Services\WithdrawalService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class TenantBalanceController extends Controller
{
    public function __construct(
        protected WithdrawalService $withdrawalService
    ) {}

    public function show(Request $request): JsonResponse
    {
        // tenant_id dijamin oleh Middleware EnsureTenantScope 
        $tenantId = (int) $request->input('tenant_id');
        $balance = $this->withdrawalService->getBalance($tenantId);

        return response()->json([
            'data' => new TenantBalanceResource($balance)
        ], 200);
    }

    public function ledgers(Request $request): JsonResponse
    {
        $tenantId = (int) $request->input('tenant_id');
        $ledgers = $this->withdrawalService->getLedgers($tenantId);

        return response()->json([
            'data' => LedgerResource::collection($ledgers)
        ], 200);
    }
}