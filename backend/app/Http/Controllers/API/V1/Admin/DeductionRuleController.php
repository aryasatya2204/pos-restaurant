<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreDeductionRuleRequest;
use App\Http\Resources\DeductionRuleResource;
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
}