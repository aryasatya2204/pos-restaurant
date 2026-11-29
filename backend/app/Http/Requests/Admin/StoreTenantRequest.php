<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class StoreTenantRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'name' => 'required|string|max:255',
            'email' => 'required|email|max:255|unique:users,email',
            'password' => 'required|string|min:6',
            'is_active' => 'nullable|boolean',
            'commission' => 'nullable|array',
            'commission.tenant_share_rate' => 'nullable|numeric|min:0|max:1',
            'commission.restaurant_share_rate' => 'nullable|numeric|min:0|max:1',
            'commission.valid_from' => 'nullable|date',
        ];
    }
}