<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreDeductionRuleRequest;
use App\Http\Resources\DeductionRuleResource;
use App\Models\DeductionRule;
use App\Services\AuditLogService;
use App\Services\DeductionService;
use Illuminate\Http\JsonResponse;

class DeductionRuleController extends Controller
{
    public function __construct(
        protected DeductionService $deductionService
    ) {}

    public function index(): JsonResponse
    {
        $rules = $this->deductionService->getRules();
        return response()->json([
            'data' => DeductionRuleResource::collection($rules)
        ], 200);
    }

    public function store(StoreDeductionRuleRequest $request): JsonResponse
    {
        $rule = $this->deductionService->createRule($request->validated());
        return response()->json([
            'data' => new DeductionRuleResource($rule)
        ], 201);
    }

    public function update(StoreDeductionRuleRequest $request, int $id): JsonResponse
    {
        $rule = DeductionRule::findOrFail($id);
        $oldValue = $rule->only([
            'tenant_id', 'code', 'name', 'type', 'basis', 'value',
            'apply_when', 'period', 'sequence', 'valid_from', 'valid_to', 'is_active'
        ]);

        $rule->update($request->validated());

        AuditLogService::log(
            action: 'UPDATE_DEDUCTION_RULE',
            entityType: 'DeductionRule',
            entityId: $rule->id,
            oldValue: $oldValue,
            newValue: $rule->only(array_keys($oldValue))
        );

        return response()->json([
            'data' => new DeductionRuleResource($rule->fresh('tenant'))
        ], 200);
    }
}