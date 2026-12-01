<?php

namespace App\Models\Developer;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class DeveloperProfile extends Model
{
    use HasFactory;

    protected $fillable = [
        'slug',
        'full_name',
        'role_title',
        'headline',
        'story',
        'bio',
        'avatar_url',
        'email',
        'phone',
        'whatsapp',
        'location',
        'website_url',
        'github_url',
        'linkedin_url',
        'instagram_url',
        'tech_stack',
        'highlights',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'tech_stack' => 'array',
            'highlights' => 'array',
            'is_active' => 'boolean',
        ];
    }

    public function items(): HasMany
    {
        return $this->hasMany(DeveloperPortfolioItem::class, 'developer_profile_id')
            ->orderBy('sort_order')
            ->orderBy('id');
    }
}
