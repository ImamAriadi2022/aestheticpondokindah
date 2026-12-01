<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        if (!Schema::hasTable('developer_profiles')) {
            Schema::create('developer_profiles', function (Blueprint $table) {
                $table->id();
                $table->string('slug', 100)->unique();
                $table->string('full_name', 150);
                $table->string('role_title', 150);
                $table->string('headline', 255);
                $table->text('story');
                $table->text('bio')->nullable();
                $table->string('avatar_url', 500)->nullable();
                $table->string('email', 150)->nullable();
                $table->string('phone', 50)->nullable();
                $table->string('whatsapp', 50)->nullable();
                $table->string('location', 150)->nullable();
                $table->string('website_url', 255)->nullable();
                $table->string('github_url', 255)->nullable();
                $table->string('linkedin_url', 255)->nullable();
                $table->string('instagram_url', 255)->nullable();
                $table->json('tech_stack')->nullable();
                $table->json('highlights')->nullable();
                $table->boolean('is_active')->default(true);
                $table->timestamps();
            });
        }

        if (!Schema::hasTable('developer_portfolio_items')) {
            Schema::create('developer_portfolio_items', function (Blueprint $table) {
                $table->id();
                $table->foreignId('developer_profile_id')
                    ->constrained('developer_profiles')
                    ->cascadeOnDelete();
                $table->string('category', 60)->default('feature');
                $table->string('title', 200);
                $table->string('subtitle', 200)->nullable();
                $table->string('period', 80)->nullable();
                $table->text('description')->nullable();
                $table->json('tags')->nullable();
                $table->string('link_url', 255)->nullable();
                $table->integer('sort_order')->default(0);
                $table->boolean('is_published')->default(true);
                $table->timestamps();

                $table->index(['developer_profile_id', 'sort_order'], 'dev_portfolio_profile_sort_idx');
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('developer_portfolio_items');
        Schema::dropIfExists('developer_profiles');
    }
};
