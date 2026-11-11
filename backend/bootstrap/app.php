<?php

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Http\Request;
use App\Http\Middleware\JwtMiddleware;
use App\Http\Middleware\RoleMiddleware;
use App\Http\Middleware\EnsureTenantScope;
use App\Http\Middleware\SecurityHeadersMiddleware;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;
use Illuminate\Auth\AuthenticationException;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
        then: function () {
            // Rate Limiter untuk API Login Auth (Max 5x per menit)
            RateLimiter::for('login', function (Request $request) {
                return Limit::perMinute(5)->by($request->ip());
            });

            // Rate Limiter untuk General API (Max 120x per menit)
            RateLimiter::for('api', function (Request $request) {
                return Limit::perMinute(120)->by($request->user()?->id ?: $request->ip());
            });
        }
    )
    ->withMiddleware(function (Middleware $middleware) {
        // Global Middleware (Injeksi Security Headers di semua request)
        $middleware->append(SecurityHeadersMiddleware::class);

        // Alias Middleware Custom
        $middleware->alias([
            'jwt.auth' => JwtMiddleware::class,
            'role' => RoleMiddleware::class,
            'tenant.scope' => EnsureTenantScope::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions) {
        // Standardized Exception Response (Menutup kebocoran stack trace error)
        $exceptions->renderable(function (NotFoundHttpException $e, Request $request) {
            if ($request->is('api/*')) {
                return response()->json([
                    'message' => 'Resource atau endpoint yang Anda cari tidak ditemukan.'
                ], 404);
            }
        });

        $exceptions->renderable(function (AccessDeniedHttpException $e, Request $request) {
            if ($request->is('api/*')) {
                return response()->json([
                    'message' => 'Anda tidak memiliki hak akses untuk fungsi ini.'
                ], 403);
            }
        });

        $exceptions->renderable(function (AuthenticationException $e, Request $request) {
            if ($request->is('api/*')) {
                return response()->json([
                    'message' => 'Unauthenticated / Token otorisasi tidak valid.'
                ], 401);
            }
        });

        $exceptions->renderable(function (Throwable $e, Request $request) {
            if ($request->is('api/*') && !config('app.debug')) {
                return response()->json([
                    'message' => 'Terjadi kesalahan pada server. Silakan hubungi tim administrator.'
                ], 500);
            }
        });
    })->create();