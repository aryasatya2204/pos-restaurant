<?php

namespace App\Services;

use App\Http\Requests\Auth\LoginRequest;
use App\Models\User;
use App\Services\AuditLogService;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\ValidationException;
use PHPOpenSourceSaver\JWTAuth\JWTGuard;

class AuthService
{
    /**
     * Helper privat untuk mendapatkan JWT Guard bertipe spesifik.
     */
    private function guard(): JWTGuard
    {
        /** @var JWTGuard */
        return Auth::guard('api');
    }

    public function login(LoginRequest $request): array
    {
        $credentials = $request->only('email', 'password');

        if (!$token = $this->guard()->attempt($credentials)) {
            // Catat log kegagalan login
            AuditLogService::log(
                action: 'LOGIN_FAILED',
                userId: null,
                newValue: ['email' => $request->email]
            );

            // Pesan error generik demi keamanan
            throw ValidationException::withMessages([
                'email' => ['Kredensial yang dimasukkan tidak valid.'],
            ]);
        }

        /** @var User $user */
        $user = $this->guard()->user();

        // Catat log sukses login
        AuditLogService::log(
            action: 'LOGIN_SUCCESS',
            userId: $user->id
        );

        return $this->respondWithToken((string)$token, $user);
    }

    public function logout(): void
    {
        $userId = $this->guard()->id();

        AuditLogService::log(
            action: 'LOGOUT',
            userId: $userId
        );

        $this->guard()->logout();
    }

    public function me(): array
    {
        /** @var User $user */
        $user = $this->guard()->user();
        $user->load(['role', 'tenant']);

        return [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'role' => $user->role->name ?? null,
            'tenant' => $user->tenant ? [
                'id' => $user->tenant->id,
                'name' => $user->tenant->name,
            ] : null,
        ];
    }

    private function respondWithToken(string $token, User $user): array
    {
        return [
            'access_token' => $token,
            'token_type' => 'bearer',
            'expires_in' => $this->guard()->factory()->getTTL() * 60, // TTL 8 jam (dalam detik)
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role->name ?? null,
                'tenant_id' => $user->tenant_id,
            ],
        ];
    }
}