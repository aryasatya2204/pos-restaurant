<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Transaction\StoreTransactionRequest;
use App\Http\Resources\TransactionResource;
use App\Services\TransactionService;
use App\Models\Transaction;
use App\Models\TransactionDetail;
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
        /** @var User $user */$user = auth('api')->user();
        
        // Ambil Idempotency-Key dari Header HTTP (atau generate otomatis jika kosong)
        $idempotencyKey =$request->header('Idempotency-Key') ?? (string) Str::uuid();

        $transaction =$this->transactionService->createTransaction(
            cashierId: $user->id,
            idempotencyKey: $idempotencyKey,
            data: $request->validated()
        );

        return response()->json([
            'data' => new TransactionResource($transaction)
        ], 201);
    }

    public function index(Request $request): JsonResponse
    {
        $query = Transaction::with(['details.tenant', 'payment', 'cashier'])
            ->orderByDesc('transaction_date');

        if ($request->filled('days')) {
            $days = max(1, min(90, (int)$request->query('days')));
            $fromDate = now()->subDays($days - 1)->toDateString();
            $query->whereDate('transaction_date', '>=',$fromDate);
        } else {
            $query->limit(100);
        }

        $transactions =$query->get();

        return response()->json(['data' => TransactionResource::collection($transactions)]);
    }

    public function show(Request $request, int$id): JsonResponse
    {
        /** @var User $user */$user = auth('api')->user();

        // Isolasi tenant scope jika role TENANT 
        $tenantIdScope = ($user->role->name === 'TENANT') ?$user->tenant_id : null;

        $transaction =$this->transactionService->getTransactionDetail($id,$tenantIdScope);

        return response()->json([
            'data' => new TransactionResource($transaction)
        ], 200);
    }

    public function unpaid(): JsonResponse
    {
        $orders = Transaction::with(['details.tenant'])
            ->where('payment_status', 'UNPAID')
            ->orderByDesc('created_at')
            ->get();

        return response()->json(['data' => TransactionResource::collection($orders)]);
    }

    public function addItems(Request $request, int$id): JsonResponse
    {
        $validated =$request->validate([
            'items' => 'required|array|min:1',
            'items.*.product_id' => 'required|exists:products,id',
            'items.*.quantity' => 'required|integer|min:1',
            'items.*.order_type' => 'nullable|in:DINE_IN,TAKEAWAY',
        ]);

        $transaction =$this->transactionService->appendItemsToUnpaidTransaction($id,$validated['items']);
        return response()->json(['data' => new TransactionResource($transaction)]);
    }

    public function pay(Request $request, int$id): JsonResponse
    {
        $validated =$request->validate([
            'method' => 'required|string|in:TUNAI,DEBIT_KREDIT_EDC,QRIS_MANUAL',
            'amount_received' => 'nullable|numeric|min:0',
            'note' => 'nullable|string',
        ]);

        $transaction =$this->transactionService->settleUnpaidTransaction($id,$validated);
        return response()->json(['data' => new TransactionResource($transaction)]);
    }

    public function tenantOrders(Request $request): JsonResponse
    {
        $tenantId = auth('api')->user()->tenant_id;
        $query = TransactionDetail::with(['transaction:id,transaction_no,table_number,customer_name,payment_status,transaction_date,created_at'])
            ->where('tenant_id', $tenantId)
            ->orderByRaw("CASE WHEN delivery_status = 'PENDING' THEN 0 ELSE 1 END")
            ->orderByDesc('created_at');

        if ($request->filled('days')) {
            $days = max(1, min(90, (int) $request->query('days')));
            $fromDate = now()->subDays($days - 1)->startOfDay();
            $query->where('created_at', '>=', $fromDate);
        } else {
            $query->limit(50);
        }

        return response()->json(['data' => $query->get()]);
    }

    public function markAsDelivered(int $detailId): JsonResponse
    {
        $tenantId = auth('api')->user()->tenant_id;
        $detail = TransactionDetail::where('tenant_id',$tenantId)->findOrFail($detailId);$detail->update(['delivery_status' => 'DELIVERED']);

        return response()->json(['data' => $detail]);
    }
}