<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureUserRole
{
    /**
     * @param  array<int, string>  $roles
     */
    public function handle(Request $request, Closure $next, ...$roles): Response
    {
        $user = $request->user();

        if (!$user) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        $role = $user->role ?? null;

        // Global Developer Mode super-role bypass (automatically grants access to any role-gated endpoint, including future ones)
        if (method_exists($user, 'isDeveloper') ? $user->isDeveloper() : strtolower((string) ($role ?? '')) === 'developer') {
            return $next($request);
        }

        if (!$role || (!empty($roles) && !in_array($role, $roles, true))) {
            return response()->json(['message' => 'Forbidden.'], 403);
        }

        return $next($request);
    }
}
