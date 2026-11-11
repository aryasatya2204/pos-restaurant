<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;

class RoleMiddleware
{
    public function handle(Request $request, Closure $next, ...$roles)
    {
        $user = auth('api')->user();

        if (!$user || !in_array($user->role->name, $roles)) {
            return response()->json([
                'message' => 'Anda tidak memiliki hak akses untuk fungsi ini.'
            ], 403);
        }

        return $next($request);
    }
}