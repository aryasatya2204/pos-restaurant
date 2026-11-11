<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use PHPOpenSourceSaver\JWTAuth\Facades\JWTAuth;
use PHPOpenSourceSaver\JWTAuth\Exceptions\TokenInvalidException;
use PHPOpenSourceSaver\JWTAuth\Exceptions\TokenExpiredException;
use Exception;

class JwtMiddleware
{
    public function handle(Request $request, Closure $next)
    {
        try {
            JWTAuth::parseToken()->authenticate();
        } catch (Exception $e) {
            if ($e instanceof TokenInvalidException) {
                return response()->json(['message' => 'Token tidak valid'], 401);
            } else if ($e instanceof TokenExpiredException) {
                return response()->json(['message' => 'Token telah kedaluwarsa, silakan login ulang'], 401);
            } else {
                return response()->json(['message' => 'Token otorisasi tidak ditemukan'], 401);
            }
        }
        return $next($request);
    }
}