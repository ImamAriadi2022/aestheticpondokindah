<?php

namespace App\Http\Controllers\Api\Developer;

use App\Http\Controllers\Controller;
use App\Models\Developer\DeveloperPortfolioItem;
use App\Models\Developer\DeveloperProfile;
use App\Models\Shared\User\User;
use App\Services\Shared\Media\ImageOptimizationService;
use Database\Seeders\DeveloperProfileSeeder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Schema;

class DeveloperProfileController extends Controller
{
    private const DEFAULT_SLUG = 'imam-ariadi';

    /**
     * Public showcase endpoint (`GET /api/public/developer-profile/{slug?}`).
     * Gracefully falls back to default seed data if migration has not run yet.
     */
    public function publicShow(Request $request, string $slug = self::DEFAULT_SLUG): JsonResponse
    {
        $targetSlug = trim($slug) !== '' ? trim($slug) : self::DEFAULT_SLUG;

        try {
            if (!Schema::hasTable('developer_profiles')) {
                return response()->json([
                    'profile' => DeveloperProfileSeeder::defaultProfileData(),
                    'items' => DeveloperProfileSeeder::defaultItemsData(),
                    'source' => 'default_fallback',
                ]);
            }

            $profile = DeveloperProfile::query()->where('slug', $targetSlug)->first();
            if (!$profile && $targetSlug === self::DEFAULT_SLUG) {
                (new DeveloperProfileSeeder())->run();
                $profile = DeveloperProfile::query()->where('slug', $targetSlug)->first();
            }

            if (!$profile || !$profile->is_active) {
                return response()->json([
                    'message' => 'Profil developer tidak ditemukan.',
                ], 404);
            }

            $items = Schema::hasTable('developer_portfolio_items')
                ? $profile->items()->where('is_published', true)->get()->toArray()
                : DeveloperProfileSeeder::defaultItemsData();

            return response()->json([
                'profile' => $profile->toArray(),
                'items' => $items,
                'source' => 'database',
            ])->header('Cache-Control', 'public, max-age=60, stale-while-revalidate=180');
        } catch (\Throwable $e) {
            return response()->json([
                'profile' => DeveloperProfileSeeder::defaultProfileData(),
                'items' => DeveloperProfileSeeder::defaultItemsData(),
                'source' => 'default_fallback',
            ]);
        }
    }

    /**
     * Developer-only read endpoint including unpublished items (`GET /api/developer/profile`).
     */
    public function show(): JsonResponse
    {
        $profile = $this->resolveOrSeedProfile();

        return response()->json([
            'profile' => $profile->toArray(),
            'items' => $profile->items()->get()->toArray(),
        ]);
    }

    /**
     * Developer-only update endpoint for `/imam-ariadi` profile (`PUT /api/developer/profile`).
     */
    public function update(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'full_name' => ['required', 'string', 'max:150'],
            'role_title' => ['required', 'string', 'max:150'],
            'headline' => ['required', 'string', 'max:255'],
            'story' => ['required', 'string', 'max:10000'],
            'bio' => ['nullable', 'string', 'max:3000'],
            'avatar_url' => ['nullable', 'string', 'max:500'],
            'avatar_base64' => ['nullable', 'string'],
            'email' => ['nullable', 'email', 'max:150'],
            'phone' => ['nullable', 'string', 'max:50'],
            'whatsapp' => ['nullable', 'string', 'max:50'],
            'location' => ['nullable', 'string', 'max:150'],
            'website_url' => ['nullable', 'string', 'max:255'],
            'github_url' => ['nullable', 'string', 'max:255'],
            'linkedin_url' => ['nullable', 'string', 'max:255'],
            'instagram_url' => ['nullable', 'string', 'max:255'],
            'tech_stack' => ['nullable', 'array'],
            'tech_stack.*' => ['string', 'max:60'],
            'highlights' => ['nullable', 'array'],
            'highlights.*.label' => ['required_with:highlights', 'string', 'max:80'],
            'highlights.*.value' => ['required_with:highlights', 'string', 'max:120'],
            'is_active' => ['nullable', 'boolean'],
        ]);

        $profile = $this->resolveOrSeedProfile();

        if (!empty($validated['avatar_base64']) && str_starts_with($validated['avatar_base64'], 'data:image')) {
            try {
                $storedPath = ImageOptimizationService::optimizeAndStore(
                    $validated['avatar_base64'],
                    'avatars',
                    800,
                    800,
                    85
                );
                $sourcePath = storage_path('app/public/' . $storedPath);
                $publicDestDir = public_path('storage/avatars');
                if (!is_dir($publicDestDir)) {
                    @mkdir($publicDestDir, 0775, true);
                }
                if (file_exists($sourcePath)) {
                    @copy($sourcePath, $publicDestDir . '/' . basename($storedPath));
                }
                $validated['avatar_url'] = '/storage/' . ltrim($storedPath, '/');
            } catch (\Throwable $e) {
                return response()->json([
                    'message' => 'Gagal memproses gambar avatar: ' . $e->getMessage(),
                ], 422);
            }
        }

        unset($validated['avatar_base64']);

        if (isset($validated['tech_stack'])) {
            $validated['tech_stack'] = array_values(array_filter(
                array_map(fn ($item) => trim((string) $item), $validated['tech_stack']),
                fn ($item) => $item !== ''
            ));
        }

        $profile->update($validated);

        return response()->json([
            'message' => 'Profil developer berhasil diperbarui.',
            'profile' => $profile->fresh()->toArray(),
            'items' => $profile->items()->get()->toArray(),
        ]);
    }

    /**
     * Create a new portfolio / contribution item (`POST /api/developer/profile/items`).
     */
    public function storeItem(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'category' => ['required', 'string', 'max:60'],
            'title' => ['required', 'string', 'max:200'],
            'subtitle' => ['nullable', 'string', 'max:200'],
            'period' => ['nullable', 'string', 'max:80'],
            'description' => ['nullable', 'string', 'max:3000'],
            'tags' => ['nullable', 'array'],
            'tags.*' => ['string', 'max:40'],
            'link_url' => ['nullable', 'string', 'max:255'],
            'sort_order' => ['nullable', 'integer', 'min:0', 'max:9999'],
            'is_published' => ['nullable', 'boolean'],
        ]);

        $profile = $this->resolveOrSeedProfile();
        $nextOrder = (int) ($profile->items()->max('sort_order') ?? 0) + 1;

        $item = DeveloperPortfolioItem::create([
            'developer_profile_id' => $profile->id,
            'category' => trim($validated['category']),
            'title' => trim($validated['title']),
            'subtitle' => $validated['subtitle'] ?? null,
            'period' => $validated['period'] ?? null,
            'description' => $validated['description'] ?? null,
            'tags' => array_values(array_filter(array_map('trim', $validated['tags'] ?? []))),
            'link_url' => $validated['link_url'] ?? null,
            'sort_order' => $validated['sort_order'] ?? $nextOrder,
            'is_published' => $validated['is_published'] ?? true,
        ]);

        return response()->json([
            'message' => 'Item portofolio berhasil ditambahkan.',
            'item' => $item->toArray(),
        ], 201);
    }

    /**
     * Update an existing portfolio item (`PUT /api/developer/profile/items/{id}`).
     */
    public function updateItem(Request $request, int $id): JsonResponse
    {
        $profile = $this->resolveOrSeedProfile();
        $item = $profile->items()->where('id', $id)->firstOrFail();

        $validated = $request->validate([
            'category' => ['sometimes', 'required', 'string', 'max:60'],
            'title' => ['sometimes', 'required', 'string', 'max:200'],
            'subtitle' => ['nullable', 'string', 'max:200'],
            'period' => ['nullable', 'string', 'max:80'],
            'description' => ['nullable', 'string', 'max:3000'],
            'tags' => ['nullable', 'array'],
            'tags.*' => ['string', 'max:40'],
            'link_url' => ['nullable', 'string', 'max:255'],
            'sort_order' => ['nullable', 'integer', 'min:0', 'max:9999'],
            'is_published' => ['nullable', 'boolean'],
        ]);

        if (isset($validated['tags'])) {
            $validated['tags'] = array_values(array_filter(array_map('trim', $validated['tags'])));
        }

        $item->update($validated);

        return response()->json([
            'message' => 'Item portofolio berhasil diperbarui.',
            'item' => $item->fresh()->toArray(),
        ]);
    }

    /**
     * Delete a portfolio item (`DELETE /api/developer/profile/items/{id}`).
     */
    public function destroyItem(int $id): JsonResponse
    {
        $profile = $this->resolveOrSeedProfile();
        $item = $profile->items()->where('id', $id)->firstOrFail();
        $item->delete();

        return response()->json([
            'message' => 'Item portofolio berhasil dihapus.',
        ]);
    }

    /**
     * Dynamically introspect all registered Laravel API routes and system stats
     * so any newly added routes/roles are automatically visible in Developer Mode.
     */
    public function systemOverview(): JsonResponse
    {
        $groups = [];
        $totalRoutes = 0;

        foreach (Route::getRoutes() as $route) {
            $uri = ltrim((string) $route->uri(), '/');
            if (!str_starts_with($uri, 'api/')) {
                continue;
            }

            $methods = array_values(array_diff($route->methods(), ['HEAD']));
            if (in_array('OPTIONS', $methods, true) && str_contains($uri, '{any}')) {
                continue;
            }

            $segments = explode('/', substr($uri, 4));
            $groupKey = $segments[0] !== '' ? $segments[0] : 'root';

            $groups[$groupKey][] = [
                'methods' => $methods,
                'uri' => '/' . $uri,
                'middleware' => array_values($route->gatherMiddleware()),
            ];
            $totalRoutes++;
        }

        ksort($groups);
        $formattedGroups = [];
        foreach ($groups as $module => $endpoints) {
            usort($endpoints, fn ($a, $b) => strcmp($a['uri'], $b['uri']));
            $formattedGroups[] = [
                'module' => $module,
                'count' => count($endpoints),
                'endpoints' => $endpoints,
            ];
        }

        $roleCounts = [];
        $totalUsers = 0;
        try {
            if (Schema::hasTable('users')) {
                $totalUsers = User::query()->count();
                $roleCounts = User::query()
                    ->selectRaw("COALESCE(NULLIF(TRIM(role), ''), 'patient') as role_name, COUNT(*) as total")
                    ->groupBy('role_name')
                    ->pluck('total', 'role_name')
                    ->toArray();
            }
        } catch (\Throwable $e) {
            // Keep graceful overview even when inspecting without active DB metrics
        }

        return response()->json([
            'total_routes' => $totalRoutes,
            'total_modules' => count($formattedGroups),
            'route_groups' => $formattedGroups,
            'total_users' => $totalUsers,
            'user_counts_by_role' => $roleCounts,
            'environment' => [
                'php_version' => PHP_VERSION,
                'laravel_version' => app()->version(),
                'app_env' => config('app.env'),
                'app_url' => config('app.url'),
            ],
        ]);
    }

    private function resolveOrSeedProfile(): DeveloperProfile
    {
        $profile = DeveloperProfile::query()->where('slug', self::DEFAULT_SLUG)->first();
        if (!$profile) {
            (new DeveloperProfileSeeder())->run();
            $profile = DeveloperProfile::query()->where('slug', self::DEFAULT_SLUG)->firstOrFail();
        }

        return $profile;
    }
}
