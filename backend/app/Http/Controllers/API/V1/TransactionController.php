<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Transaction\StoreTransactionRequest;
use App\Http\Resources\TransactionResource;
use App\Services\TransactionService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use App\Models\User;

class TransactionController extends Controller
{
    public function __construct(
        protected TransactionService $transactionService
    ) {}

    public function store(StoreTransactionRequest $request): JsonResponse
    {
        /** @var User $user */
        $user = auth('api')->user();
        
        // Ambil Idempotency-Key dari Header HTTP (atau generate otomatis jika kosong)
        $idempotencyKey = $request->header('Idempotency-Key') ?? (string) Str::uuid();

        $transaction = $this->transactionService->createTransaction(
            cashierId: $user->id,
            idempotencyKey: $idempotencyKey,
            data: $request->validated()
        );

        return response()->json([
            'data' => new TransactionResource($transaction)
        ], 201);
    }

    public function show(Request $request, int $id): JsonResponse
    {
        /** @var User $user */
        $user = auth('api')->user();

        // Isolasi tenant scope jika role TENANT 
        $tenantIdScope = ($user->role->name === 'TENANT') ? $user->tenant_id : null;

        $transaction = $this->transactionService->getTransactionDetail($id, $tenantIdScope);

        return response()->json([
            'data' => new TransactionResource($transaction)
        ], 200);
    }
}