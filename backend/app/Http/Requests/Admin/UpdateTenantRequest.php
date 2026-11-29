<?php

namespace App\Http\Requests\Admin;

use App\Models\User;
use Illuminate\Foundation\Http\FormRequest;

class UpdateTenantRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $tenantId = $this->route('id');
        $tenantUser = User::where('tenant_id', $tenantId)->first();
        $ignoreUserId = $tenantUser ? $tenantUser->id : 'NULL';

        return [
            'name' => 'sometimes|required|string|max:255',
            'email' => "sometimes|required|email|max:255|unique:users,email,{$ignoreUserId}",
            'password' => 'nullable|string|min:6',
            'is_active' => 'sometimes|required|boolean',
        ];
    }
}