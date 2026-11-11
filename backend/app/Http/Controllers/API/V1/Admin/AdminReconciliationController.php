<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\ReconciliationReportResource;
use App\Services\FinancialReconciliationService;
use App\Services\DailyClosingService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminReconciliationController extends Controller
{
    public function __construct(
        protected FinancialReconciliationService $reconciliationService,
        protected DailyClosingService $dailyClosingService
    ) {}

    /**
     * Audit laporan rekonsiliasi harian untuk Admin.
     */
    public function index(Request $request): JsonResponse
    {
        $date = $request->query('date', now()->toDateString());
        $report = $this->reconciliationService->reconcile($date);

        return response()->json([
            'data' => new ReconciliationReportResource($report)
        ], 200);
    }

    /**
     * Pemicu closing harian manual dari portal Admin jika diperlukan.
     */
    public function triggerClosing(Request $request): JsonResponse
    {
        $date = $request->input('date');
        $result = $this->dailyClosingService->executeDailyClosing($date);

        return response()->json([
            'message' => 'Proses daily closing berhasil dijalankan.',
            'data' => $result
        ], 200);
    }
}