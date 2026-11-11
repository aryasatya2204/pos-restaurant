<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;

class EnsureTenantScope
{
    /**
     * Memastikan role TENANT tidak dapat memanipulasi tenant_id dari input request (Proteksi IDOR).
     */
    public function handle(Request $request, Closure $next)
    {
        $user = auth('api')->user();

        if ($user && $user->role->name === 'TENANT') {
            // Paksa override parameter tenant_id menggunakan tenant_id dari Token JWT
            $request->merge([
                'tenant_id' => $user->tenant_id
            ]);
        }

        return $next($request);
    }
}