<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use App\Services\AuthService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;
use App\Services\AuditLogService;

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

    public function updateProfile(Request $request): JsonResponse
    {
        /** @var \App\Models\User $user */
        $user = auth('api')->user();

        $validated = $request->validate([
            'name' => 'required|string|max:100',
            'current_password' => 'nullable|required_with:new_password|string',
            'new_password' => 'nullable|string|min:6|confirmed',
        ]);

        $oldName = $user->name;
        $passwordChanged = false;

        if (!empty($validated['new_password'])) {
            if (!Hash::check($validated['current_password'], $user->password)) {
                throw ValidationException::withMessages([
                    'current_password' => ['Kata sandi saat ini tidak sesuai.']
                ]);
            }
            $user->password = Hash::make($validated['new_password']);
            $passwordChanged = true;
        }

        $user->name = $validated['name'];
        $user->save();

        AuditLogService::log(
            action: $passwordChanged ? 'UPDATE_PASSWORD' : 'UPDATE_PROFILE',
            entityType: 'User',
            entityId: $user->id,
            oldValue: ['name' => $oldName],
            newValue: [
                'name' => $user->name,
                'password_changed' => $passwordChanged ? 'Ya' : 'Tidak',
            ]
        );

        return response()->json([
            'message' => 'Profil pengguna berhasil diperbarui.',
            'data' => $this->authService->me(),
        ], 200);
    }
}