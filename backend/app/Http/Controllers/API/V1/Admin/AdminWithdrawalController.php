<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\ApproveWithdrawalRequest;
use App\Http\Requests\CompleteWithdrawalRequest;
use App\Http\Resources\WithdrawalResource;
use App\Services\WithdrawalService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use App\Models\User;

class AdminWithdrawalController extends Controller
{
    public function __construct(
        protected WithdrawalService $withdrawalService
    ) {}

    public function index(Request $request): JsonResponse
    {
        $status = $request->query('status'); // PENDING, APPROVED, REJECTED, COMPLETED
        $withdrawals = $this->withdrawalService->getAllWithdrawals($status);

        return response()->json([
            'data' => WithdrawalResource::collection($withdrawals)
        ], 200);
    }

    public function approve(int $id): JsonResponse
    {
        /** @var User $user */
        $user = auth('api')->user();

        $withdrawal = $this->withdrawalService->approveWithdrawal($user->id, $id);

        return response()->json([
            'data' => new WithdrawalResource($withdrawal)
        ], 200);
    }

    public function reject(ApproveWithdrawalRequest $request, int $id): JsonResponse
    {
        /** @var User $user */
        $user = auth('api')->user();

        $withdrawal = $this->withdrawalService->rejectWithdrawal(
            adminId: $user->id,
            withdrawalId: $id,
            reason: $request->input('reason')
        );

        return response()->json([
            'data' => new WithdrawalResource($withdrawal)
        ], 200);
    }

    public function complete(CompleteWithdrawalRequest $request, int $id): JsonResponse
    {
        /** @var User $user */
        $user = auth('api')->user();

        $withdrawal = $this->withdrawalService->completeWithdrawal(
            adminId: $user->id,
            withdrawalId: $id,
            paymentReference: $request->input('payment_reference')
        );

        return response()->json([
            'data' => new WithdrawalResource($withdrawal)
        ], 200);
    }
}