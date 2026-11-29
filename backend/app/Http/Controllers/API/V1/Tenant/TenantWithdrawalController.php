<?php

namespace App\Http\Controllers\Api\V1\Tenant;

use App\Http\Controllers\Controller;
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
        $tenantId = (int) ($request->input('tenant_id') ?: auth('api')->user()?->tenant_id);
        $withdrawals = $this->withdrawalService->getWithdrawalsForTenant($tenantId);

        return response()->json([
            'data' => WithdrawalResource::collection($withdrawals),
        ], 200);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'amount' => 'required|numeric|min:10000',
            'bank_account' => 'required_without:destination_info|nullable|string|max:255',
            'destination_info' => 'required_without:bank_account|nullable|string|max:255',
            'note' => 'nullable|string|max:255',
        ]);

        $tenantId = (int) ($request->input('tenant_id') ?: auth('api')->user()?->tenant_id);
        $idempotencyKey = $request->header('Idempotency-Key') ?? (string) Str::uuid();

        $baseDestination = trim((string) ($validated['destination_info'] ?? $validated['bank_account']));
        $note = trim((string) ($validated['note'] ?? ''));
        $destinationInfo = $note !== '' ? "{$baseDestination} (Catatan: {$note})" : $baseDestination;

        $withdrawal = $this->withdrawalService->requestWithdrawal(
            tenantId: $tenantId,
            idempotencyKey: $idempotencyKey,
            amount: (float) $validated['amount'],
            destinationInfo: $destinationInfo
        );

        return response()->json([
            'data' => new WithdrawalResource($withdrawal->load('approvals')),
        ], 201);
    }
}