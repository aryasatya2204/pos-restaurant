<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ReconciliationReportResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'reconciliation_date' => $this['reconciliation_date'],
            'is_balanced' => (bool) $this['is_balanced'],
            'transaction_audit' => [
                'header_total_amount' => (float) $this['transaction_audit']['header_total_amount'],
                'sum_tenant_share' => (float) $this['transaction_audit']['sum_tenant_share'],
                'sum_restaurant_share' => (float) $this['transaction_audit']['sum_restaurant_share'],
                'calculated_split_total' => (float) $this['transaction_audit']['calculated_split_total'],
                'discrepancy' => (float) $this['transaction_audit']['discrepancy'],
            ],
            'ledger_audit' => [
                'current_available_balance' => (float) $this['ledger_audit']['current_available_balance'],
                'current_held_balance' => (float) $this['ledger_audit']['current_held_balance'],
                'total_db_balance' => (float) $this['ledger_audit']['total_db_balance'],
                'expected_ledger_balance' => (float) $this['ledger_audit']['expected_ledger_balance'],
                'discrepancy' => (float) $this['ledger_audit']['discrepancy'],
            ],
        ];
    }
}