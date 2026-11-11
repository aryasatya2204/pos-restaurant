<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\AuditLogResource;
use App\Services\AuditLogQueryService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminAuditLogController extends Controller
{
    public function __construct(
        protected AuditLogQueryService $auditLogQueryService
    ) {}

    public function index(Request $request): JsonResponse
    {
        $filters = $request->only(['action', 'entity_type', 'user_id', 'date_from', 'date_to']);
        $perPage = (int) $request->query('per_page', 20);

        $logs = $this->auditLogQueryService->getFilteredLogs($filters, $perPage);

        return response()->json([
            'data' => AuditLogResource::collection($logs),
            'meta' => [
                'current_page' => $logs->currentPage(),
                'last_page' => $logs->lastPage(),
                'per_page' => $logs->perPage(),
                'total' => $logs->total(),
            ]
        ], 200);
    }
}