<?php

namespace Database\Seeders;

use App\Models\Developer\DeveloperPortfolioItem;
use App\Models\Developer\DeveloperProfile;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Schema;

class DeveloperProfileSeeder extends Seeder
{
    /**
     * Default seed payload for the public creator showcase (`/imam-ariadi`).
     * Used by both the database seeder and safe fallback when migrations have not run yet.
     *
     * @return array<string, mixed>
     */
    public static function defaultProfileData(): array
    {
        return [
            'slug' => 'imam-ariadi',
            'full_name' => 'Imam Ariadi',
            'role_title' => 'Full-Stack Software Engineer & System Architect',
            'headline' => 'Website Aesthetic Pondok Indah Dental Clinic Dirancang & Dikembangkan oleh Imam Ariadi',
            'story' => "Seluruh ekosistem digital Aesthetic Pondok Indah Dental Clinic ini dibangun dari nol hingga siap produksi oleh Imam Ariadi — mencakup website publik modern berbasis SPA & Progressive Web App (PWA), sistem reservasi online pasien & E-Ticket instan, portal pasien dan keanggotaan eksklusif, Electronic Medical Record (EMR) dokter lengkap dengan odontogram, dashboard operasional admin klinik, integrasi pembayaran DOKU Checkout API (Production), otomatisasi notifikasi WhatsApp Zesta Gateway, hingga sistem pelacakan UTM & Acquisition Analytics.\n\nDirancang dengan fokus pada kecepatan akses, keamanan data medis pasien, kemudahan penggunaan lintas perangkat desktop maupun mobile, serta arsitektur modular yang mudah dikembangkan untuk kebutuhan klinik di masa mendatang.",
            'bio' => 'Full-Stack Developer yang berfokus pada pengembangan sistem informasi kesehatan, platform klinik digital, REST API Laravel berkeamanan tinggi, serta antarmuka web modern React + TypeScript.',
            'avatar_url' => '/logo/logo-vertikal.webp',
            'email' => 'imamariadi775@gmail.com',
            'phone' => '+62887437525399',
            'whatsapp' => '+62887437525399',
            'location' => 'Jakarta, Indonesia',
            'website_url' => 'https://aestheticpondokindah.com',
            'github_url' => 'https://github.com/ImamAriadi2022',
            'linkedin_url' => '',
            'instagram_url' => '',
            'tech_stack' => [
                'Laravel 12',
                'PHP 8.3',
                'React 19',
                'TypeScript',
                'Vite',
                'Tailwind CSS',
                'MySQL',
                'PWA',
                'DOKU Checkout API',
                'REST API / OpenAPI',
            ],
            'highlights' => [
                ['label' => 'Peran Utama', 'value' => 'Lead Full-Stack Developer'],
                ['label' => 'Arsitektur', 'value' => 'Laravel 12 + React 19 SPA/PWA'],
                ['label' => 'Integrasi', 'value' => 'DOKU, Zesta WA, WebPush & OAuth'],
                ['label' => 'Status Produksi', 'value' => 'Live & Terverifikasi'],
            ],
            'is_active' => true,
        ];
    }

    /**
     * Default portfolio / module items for `/imam-ariadi`.
     *
     * @return array<int, array<string, mixed>>
     */
    public static function defaultItemsData(): array
    {
        return [
            [
                'category' => 'feature',
                'title' => 'Sistem Reservasi Online, Antrean Klinik & E-Ticket',
                'subtitle' => 'Guest & Patient Booking Engine',
                'period' => '2026',
                'description' => 'Wizard reservasi 4 langkah berbasis jadwal praktik dokter real-time, tanda tangan persetujuan digital, E-Ticket PDF, pengingat otomatis H-1, dan panel persetujuan Admin Klinik.',
                'tags' => ['React', 'Laravel', 'Scheduling', 'E-Ticket'],
                'link_url' => '/booking/new',
                'sort_order' => 1,
                'is_published' => true,
            ],
            [
                'category' => 'project',
                'title' => 'Integrasi Pembayaran DOKU Checkout API (Production) & Membership',
                'subtitle' => 'Online Payment & Tier Loyalty System',
                'period' => '2026',
                'description' => 'Integrasi penuh DOKU Checkout HMAC-SHA256 dalam mode pop-up interaktif, verifikasi webhook otomatis tanpa filter channel, serta aktivasi tier Bronze/Gold/Platinum beserta poin reward.',
                'tags' => ['DOKU API', 'HMAC-SHA256', 'Webhook', 'Loyalty'],
                'link_url' => '/membership/upgrade',
                'sort_order' => 2,
                'is_published' => true,
            ],
            [
                'category' => 'feature',
                'title' => 'Electronic Medical Record (EMR) Dokter & Tindak Lanjut Pasien',
                'subtitle' => 'Doctor Portal & Automated Follow-Up',
                'period' => '2026',
                'description' => 'Rekam medis digital SOAP, diagnosa ICD-10, odontogram interaktif, konsultasi chat dokter-pasien, dan scheduler otomatis follow-up H+3 pasca-perawatan melalui WhatsApp Zesta & Web Push.',
                'tags' => ['EMR', 'Odontogram', 'WebPush', 'WhatsApp API'],
                'link_url' => '/doctors',
                'sort_order' => 3,
                'is_published' => true,
            ],
            [
                'category' => 'feature',
                'title' => 'Custom UTM Traffic Tracking & Acquisition Overview Dashboard',
                'subtitle' => 'Marketing Attribution & Analytics',
                'period' => '2026',
                'description' => 'Pelacakan otomatis sumber pengunjung media sosial berbasis UTM & referrer dengan deduplikasi sesi, dilengkapi Donut Chart, Area Chart, tabel breakdown, dan UTM Link Builder di Dashboard Admin.',
                'tags' => ['Analytics', 'UTM Tracking', 'Recharts', 'RBAC'],
                'link_url' => '/services',
                'sort_order' => 4,
                'is_published' => true,
            ],
        ];
    }

    /**
     * Run the database seeds (idempotent — never overwrites customized profile/items).
     */
    public function run(): void
    {
        if (!Schema::hasTable('developer_profiles')) {
            return;
        }

        $defaults = self::defaultProfileData();
        $profile = DeveloperProfile::firstOrCreate(
            ['slug' => $defaults['slug']],
            $defaults
        );

        if (Schema::hasTable('developer_portfolio_items') && $profile->items()->count() === 0) {
            foreach (self::defaultItemsData() as $item) {
                DeveloperPortfolioItem::create(array_merge($item, [
                    'developer_profile_id' => $profile->id,
                ]));
            }
        }
    }
}
