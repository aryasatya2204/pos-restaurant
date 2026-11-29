<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class TenantResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $tenantUser = $this->relationLoaded('users')
            ? $this->users->first()
            : $this->users()->first();

        return [
            'id' => $this->id,
            'name' => $this->name,
            'email' => $tenantUser?->email,
            'user' => $tenantUser ? [
                'id' => $tenantUser->id,
                'name' => $tenantUser->name,
                'email' => $tenantUser->email,
            ] : null,
            'is_active' => (bool) $this->is_active,
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}