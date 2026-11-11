<?php

namespace App\Http\Requests\Tenant;

use Illuminate\Foundation\Http\FormRequest;

class StoreProductRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'name' => 'required|string|max:255',
            'price' => 'required|numeric|min:0',
            'hpp' => 'nullable|numeric|min:0', // HPP opsional saat diisi tenant
            'is_active' => 'nullable|boolean',
        ];
    }
}