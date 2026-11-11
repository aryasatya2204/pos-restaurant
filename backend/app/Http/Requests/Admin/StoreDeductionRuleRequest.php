<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class StoreDeductionRuleRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'tenant_id' => 'nullable|integer|exists:tenants,id', // NULL = Global rule
            'code' => 'required|string|max:50',
            'name' => 'required|string|max:255',
            'type' => 'required|string|in:PERCENTAGE,FIXED',
            'basis' => 'required|string|in:TENANT_SHARE,REMAINING',
            'value' => 'required|numeric|min:0',
            'apply_when' => 'required|string|in:ALWAYS,TARGET_MET,TARGET_NOT_MET',
            'period' => 'required|string|in:DAILY,MONTHLY',
            'sequence' => 'nullable|integer|min:1',
            'valid_from' => 'required|date',
            'valid_to' => 'nullable|date|after_or_equal:valid_from',
            'is_active' => 'nullable|boolean',
        ];
    }
}