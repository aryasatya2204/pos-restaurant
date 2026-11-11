<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use App\Services\AuthService;
use Illuminate\Http\JsonResponse;

class AuthController extends Controller
{
    public function __construct(
        protected AuthService $authService
    ) {}

    public function login(LoginRequest $request): JsonResponse
    {
        $result = $this->authService->login($request);
        return response()->json([
            'data' => $result
        ], 200);
    }

    public function logout(): JsonResponse
    {
        $this->authService->logout();
        return response()->json([
            'message' => 'Berhasil keluar dari sistem.'
        ], 200);
    }

    public function me(): JsonResponse
    {
        $result = $this->authService->me();
        return response()->json([
            'data' => $result
        ], 200);
    }
}