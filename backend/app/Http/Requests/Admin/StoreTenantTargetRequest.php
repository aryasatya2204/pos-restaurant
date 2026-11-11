<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class StoreTenantTargetRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'tenant_id' => 'required|integer|exists:tenants,id',
            'period_type' => 'required|string|in:DAILY,WEEKLY,MONTHLY,CUSTOM',
            'target_amount' => 'required|numeric|min:0',
            'income_basis' => 'nullable|string',
            'green_min_pct' => 'nullable|numeric|min:0|max:100',
            'yellow_min_pct' => 'nullable|numeric|min:0|max:100',
            'valid_from' => 'required|date',
            'valid_to' => 'nullable|date|after_or_equal:valid_from',
        ];
    }
}