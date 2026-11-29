<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\WithdrawalResource;
use App\Models\User;
use App\Services\WithdrawalService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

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
            'data' => WithdrawalResource::collection($withdrawals),
        ], 200);
    }

    public function approve(int $id): JsonResponse
    {
        /** @var User $user */
        $user = auth('api')->user();

        $withdrawal = $this->withdrawalService->approveWithdrawal($user->id, $id);

        return response()->json([
            'data' => new WithdrawalResource($withdrawal),
        ], 200);
    }

    public function reject(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'reason' => 'nullable|string|max:255',
            'note' => 'nullable|string|max:255',
        ]);

        /** @var User $user */
        $user = auth('api')->user();

        $reason = trim((string) ($validated['reason'] ?? $validated['note'] ?? ''));

        $withdrawal = $this->withdrawalService->rejectWithdrawal(
            adminId: $user->id,
            withdrawalId: $id,
            reason: $reason !== '' ? $reason : null
        );

        return response()->json([
            'data' => new WithdrawalResource($withdrawal),
        ], 200);
    }

    public function complete(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'payment_reference' => 'required_without:reference_no|nullable|string|max:255',
            'reference_no' => 'required_without:payment_reference|nullable|string|max:255',
        ], [
            'payment_reference.required_without' => 'Nomor referensi transfer wajib diisi sebelum menandai selesai.',
            'reference_no.required_without' => 'Nomor referensi transfer wajib diisi sebelum menandai selesai.',
        ]);

        /** @var User $user */
        $user = auth('api')->user();

        $reference = trim((string) ($validated['payment_reference'] ?? $validated['reference_no']));

        $withdrawal = $this->withdrawalService->completeWithdrawal(
            adminId: $user->id,
            withdrawalId: $id,
            paymentReference: $reference
        );

        return response()->json([
            'data' => new WithdrawalResource($withdrawal),
        ], 200);
    }
}