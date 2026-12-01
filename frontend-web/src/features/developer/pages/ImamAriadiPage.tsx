import { useEffect, useState } from "react";
import { Link } from "react-router";
import {
  ArrowLeft,
  Award,
  Briefcase,
  Code2,
  ExternalLink,
  Github,
  Globe,
  Instagram,
  Layers,
  Linkedin,
  Loader2,
  Mail,
  MapPin,
  MessageCircle,
  Pencil,
  Phone,
  ShieldCheck,
  Sparkles,
  Terminal,
} from "lucide-react";
import { getSession } from "@/core/auth/services/session";
import { normalizeRole, ROLES } from "@/core/permissions/index";
import {
  developerProfileApi,
  type DeveloperPortfolioItemData,
  type DeveloperProfileData,
} from "@/features/developer/services/developerProfileApi";

const CATEGORY_LABELS: Record<string, string> = {
  feature: "Fitur Utama Website",
  project: "Arsitektur & Integrasi",
  experience: "Pengalaman",
  certification: "Sertifikasi & Kompetensi",
};

function formatWhatsAppUrl(phoneOrWa: string | null | undefined): string | null {
  if (!phoneOrWa) return null;
  const digits = phoneOrWa.replace(/\D/g, "");
  if (!digits) return null;
  const clean = digits.startsWith("62")
    ? digits
    : digits.startsWith("0")
    ? `62${digits.slice(1)}`
    : `62${digits}`;
  return `https://wa.me/${clean}`;
}

function getInitials(name: string): string {
  const parts = (name || "IA").trim().split(/\s+/);
  return parts
    .slice(0, 2)
    .map((p) => p.charAt(0).toUpperCase())
    .join("");
}

export default function ImamAriadiPage() {
  const [profile, setProfile] = useState<DeveloperProfileData | null>(null);
  const [items, setItems] = useState<DeveloperPortfolioItemData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const session = getSession();
  const isDeveloper = normalizeRole((session as { role?: string | null } | null)?.role) === ROLES.DEVELOPER;

  useEffect(() => {
    let active = true;
    setLoading(true);
    developerProfileApi
      .getPublicProfile("imam-ariadi")
      .then((res) => {
        if (!active) return;
        setProfile(res.profile);
        setItems(Array.isArray(res.items) ? res.items : []);
      })
      .catch((err: any) => {
        if (!active) return;
        setError(err?.message || "Halaman profil pembuat website tidak tersedia saat ini.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAF8F5] flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-[#C59E3F]" />
        <p className="text-xs font-semibold text-[#8C6B1C]">Memuat Profil Pembuat Website...</p>
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="min-h-screen bg-[#FAF8F5] flex flex-col items-center justify-center px-4 text-center">
        <div className="max-w-md bg-white border border-[#E8DFC8] rounded-3xl p-8 shadow-sm space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-[#FAF4E8] text-[#8C6B1C] flex items-center justify-center mx-auto">
            <Code2 className="w-6 h-6" />
          </div>
          <h1 className="text-lg font-extrabold text-[#2C2416]">Profil Belum Tersedia</h1>
          <p className="text-xs text-[#7A6E60]">{error || "Profil developer belum diaktifkan."}</p>
          <div className="flex items-center justify-center gap-2 pt-2">
            <Link
              to="/"
              className="px-4 py-2 rounded-xl bg-[#8C6B1C] text-white text-xs font-bold hover:bg-[#735614] transition"
            >
              Kembali ke Beranda
            </Link>
            {isDeveloper && (
              <Link
                to="/dashboard/developer?tab=profile"
                className="px-4 py-2 rounded-xl border border-[#D9C79E] text-[#8C6B1C] text-xs font-bold hover:bg-[#FAF4E8] transition"
              >
                Kelola di Developer Mode
              </Link>
            )}
          </div>
        </div>
      </div>
    );
  }

  const whatsappUrl = formatWhatsAppUrl(profile.whatsapp || profile.phone);
  const storyParagraphs = (profile.story || "").split(/\n+/).filter((p) => p.trim() !== "");

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#FAF8F5] via-[#FFFDF9] to-[#F5EFE2] text-[#2C2416]">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-40 bg-white/85 backdrop-blur-md border-b border-[#EFE6D2]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-xs font-bold text-[#6E5D46] hover:text-[#8C6B1C] transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali ke Website Klinik</span>
          </Link>

          <div className="flex items-center gap-2">
            <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FAF4E8] border border-[#E8D5A7] text-[11px] font-bold text-[#8C6B1C]">
              <ShieldCheck className="w-3.5 h-3.5" />
              Official System Creator
            </span>
            {isDeveloper && (
              <Link
                to="/dashboard/developer?tab=profile"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#2C2416] text-[#F6E2A5] text-xs font-bold hover:bg-[#3F331F] transition shadow-xs"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Edit Profil Ini</span>
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8 pb-24">
        {/* Hero Copywriting Banner */}
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#2C2416] via-[#46361E] to-[#8C6B1C] text-white p-6 sm:p-10 shadow-xl border border-[#D4AF37]/30">
          <div className="absolute -right-16 -top-16 w-64 h-64 rounded-full bg-[#E5BD57]/15 blur-3xl pointer-events-none" />
          <div className="relative flex flex-col md:flex-row items-start md:items-center gap-6 sm:gap-8">
            {/* Avatar */}
            <div className="shrink-0">
              <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-3xl bg-white/95 border-2 border-[#E8D5A7] shadow-lg overflow-hidden flex items-center justify-center">
                {profile.avatar_url ? (
                  <img
                    src={profile.avatar_url}
                    alt={profile.full_name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-2xl font-black text-[#8C6B1C]">
                    {getInitials(profile.full_name)}
                  </span>
                )}
              </div>
            </div>

            {/* Identity & Copywriting */}
            <div className="flex-1 space-y-3">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 border border-white/25 text-[11px] font-bold tracking-wide text-[#F9E7B2]">
                <Sparkles className="w-3.5 h-3.5" />
                <span>WEBSITE AUTHOR &amp; SYSTEM CREATOR</span>
              </div>

              <div>
                <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
                  {profile.full_name}
                </h1>
                <p className="text-sm sm:text-base font-semibold text-[#F4DDA0] mt-0.5">
                  {profile.role_title}
                </p>
              </div>

              <p className="text-sm sm:text-base text-white/95 font-medium leading-relaxed bg-black/20 border border-white/10 rounded-2xl px-4 py-3">
                &ldquo;{profile.headline}&rdquo;
              </p>

              {/* Direct Contact & Social Links */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {whatsappUrl && (
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition shadow-xs"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>WhatsApp</span>
                  </a>
                )}
                {profile.email && (
                  <a
                    href={`mailto:${profile.email}`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold transition border border-white/20"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>Email</span>
                  </a>
                )}
                {profile.github_url && (
                  <a
                    href={profile.github_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold transition border border-white/20"
                  >
                    <Github className="w-3.5 h-3.5" />
                    <span>GitHub</span>
                  </a>
                )}
                {profile.linkedin_url && (
                  <a
                    href={profile.linkedin_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold transition border border-white/20"
                  >
                    <Linkedin className="w-3.5 h-3.5" />
                    <span>LinkedIn</span>
                  </a>
                )}
                {profile.instagram_url && (
                  <a
                    href={profile.instagram_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold transition border border-white/20"
                  >
                    <Instagram className="w-3.5 h-3.5" />
                    <span>Instagram</span>
                  </a>
                )}
                {profile.website_url && (
                  <a
                    href={profile.website_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold transition border border-white/20"
                  >
                    <Globe className="w-3.5 h-3.5" />
                    <span>Website</span>
                  </a>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Key Highlights Grid */}
        {Array.isArray(profile.highlights) && profile.highlights.length > 0 && (
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {profile.highlights.map((hl, idx) => (
              <div
                key={`${hl.label}-${idx}`}
                className="bg-white rounded-2xl p-4 border border-[#EDE3CE] shadow-xs"
              >
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#8C7B63]">
                  {hl.label}
                </p>
                <p className="text-sm font-extrabold text-[#2C2416] mt-1">{hl.value}</p>
              </div>
            ))}
          </section>
        )}

        {/* Story & Full Profile Info */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Copywriting & Story */}
          <div className="lg:col-span-7 bg-white rounded-3xl p-6 sm:p-7 border border-[#EDE3CE] shadow-xs space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#FAF4E8] border border-[#EADBBD] flex items-center justify-center text-[#8C6B1C]">
                <Terminal className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-extrabold text-[#2C2416]">
                  Tentang Pengembangan Website Ini
                </h2>
                <p className="text-[11px] text-[#7A6E60]">
                  Cerita perancangan &amp; arsitektur platform Aesthetic Pondok Indah Dental Clinic
                </p>
              </div>
            </div>

            <div className="space-y-3 text-sm text-[#4A3F35] leading-relaxed">
              {storyParagraphs.map((paragraph, i) => (
                <p key={i}>{paragraph}</p>
              ))}
            </div>

            {profile.bio && (
              <div className="pt-3 border-t border-[#F3ECE0]">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#8C6B1C] mb-1.5">
                  Biografi Profesional
                </h3>
                <p className="text-xs sm:text-sm text-[#5C5040] leading-relaxed">{profile.bio}</p>
              </div>
            )}
          </div>

          {/* Full Identity & Tech Stack */}
          <div className="lg:col-span-5 space-y-5">
            <div className="bg-white rounded-3xl p-6 border border-[#EDE3CE] shadow-xs space-y-4">
              <h2 className="text-base font-extrabold text-[#2C2416] flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-[#8C6B1C]" />
                <span>Informasi Lengkap Pengembang</span>
              </h2>

              <dl className="space-y-3 text-xs">
                <div className="flex items-start justify-between gap-3 py-1.5 border-b border-[#F6EFE2]">
                  <dt className="text-[#8C7B63] font-semibold">Nama Lengkap</dt>
                  <dd className="font-bold text-[#2C2416] text-right">{profile.full_name}</dd>
                </div>
                <div className="flex items-start justify-between gap-3 py-1.5 border-b border-[#F6EFE2]">
                  <dt className="text-[#8C7B63] font-semibold">Peran &amp; Keahlian</dt>
                  <dd className="font-bold text-[#2C2416] text-right">{profile.role_title}</dd>
                </div>
                {profile.location && (
                  <div className="flex items-start justify-between gap-3 py-1.5 border-b border-[#F6EFE2]">
                    <dt className="text-[#8C7B63] font-semibold inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" /> Domisili
                    </dt>
                    <dd className="font-semibold text-[#2C2416] text-right">{profile.location}</dd>
                  </div>
                )}
                {profile.email && (
                  <div className="flex items-start justify-between gap-3 py-1.5 border-b border-[#F6EFE2]">
                    <dt className="text-[#8C7B63] font-semibold inline-flex items-center gap-1">
                      <Mail className="w-3.5 h-3.5" /> Email
                    </dt>
                    <dd className="font-semibold text-[#8C6B1C] text-right break-all">
                      {profile.email}
                    </dd>
                  </div>
                )}
                {(profile.whatsapp || profile.phone) && (
                  <div className="flex items-start justify-between gap-3 py-1.5 border-b border-[#F6EFE2]">
                    <dt className="text-[#8C7B63] font-semibold inline-flex items-center gap-1">
                      <Phone className="w-3.5 h-3.5" /> WhatsApp / Telp
                    </dt>
                    <dd className="font-semibold text-[#2C2416] text-right">
                      {profile.whatsapp || profile.phone}
                    </dd>
                  </div>
                )}
                {profile.github_url && (
                  <div className="flex items-start justify-between gap-3 py-1.5">
                    <dt className="text-[#8C7B63] font-semibold inline-flex items-center gap-1">
                      <Github className="w-3.5 h-3.5" /> GitHub
                    </dt>
                    <dd className="text-right">
                      <a
                        href={profile.github_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-[#8C6B1C] hover:underline inline-flex items-center gap-1"
                      >
                        <span>{profile.github_url.replace(/^https?:\/\//, "")}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </dd>
                  </div>
                )}
              </dl>
            </div>

            {Array.isArray(profile.tech_stack) && profile.tech_stack.length > 0 && (
              <div className="bg-white rounded-3xl p-6 border border-[#EDE3CE] shadow-xs space-y-3">
                <h3 className="text-sm font-extrabold text-[#2C2416] flex items-center gap-2">
                  <Layers className="w-4 h-4 text-[#8C6B1C]" />
                  <span>Tech Stack &amp; Arsitektur</span>
                </h3>
                <div className="flex flex-wrap gap-2">
                  {profile.tech_stack.map((tech, idx) => (
                    <span
                      key={`${tech}-${idx}`}
                      className="px-3 py-1.5 rounded-xl bg-[#FAF4E8] border border-[#E8D7B0] text-xs font-bold text-[#6B4F14]"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Portfolio / Built Modules & Achievements */}
        {items.length > 0 && (
          <section className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-lg sm:text-xl font-black text-[#2C2416] flex items-center gap-2">
                  <Award className="w-5 h-5 text-[#8C6B1C]" />
                  <span>Modul &amp; Karya yang Dikembangkan</span>
                </h2>
                <p className="text-xs text-[#7A6E60]">
                  Ringkasan fitur utama dan kontribusi teknis yang dibangun pada platform ini
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {items.map((item, idx) => (
                <article
                  key={item.id ?? `${item.title}-${idx}`}
                  className="bg-white rounded-2xl p-5 border border-[#EDE3CE] shadow-xs hover:border-[#C59E3F] transition flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-[#FAF4E8] border border-[#E8D7B0] text-[10px] font-bold uppercase tracking-wide text-[#8C6B1C]">
                        {CATEGORY_LABELS[item.category] || item.category}
                      </span>
                      {item.period && (
                        <span className="text-[11px] font-semibold text-[#8C7B63]">
                          {item.period}
                        </span>
                      )}
                    </div>

                    <div>
                      <h3 className="text-sm sm:text-base font-extrabold text-[#2C2416]">
                        {item.title}
                      </h3>
                      {item.subtitle && (
                        <p className="text-xs font-semibold text-[#8C6B1C] mt-0.5">
                          {item.subtitle}
                        </p>
                      )}
                    </div>

                    {item.description && (
                      <p className="text-xs text-[#5C5040] leading-relaxed">{item.description}</p>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#F6EFE2]">
                    <div className="flex flex-wrap gap-1.5">
                      {Array.isArray(item.tags) &&
                        item.tags.map((tag, tIdx) => (
                          <span
                            key={`${tag}-${tIdx}`}
                            className="px-2 py-0.5 rounded-md bg-[#FAF8F5] border border-[#EDE3CE] text-[10px] font-semibold text-[#5C5040]"
                          >
                            {tag}
                          </span>
                        ))}
                    </div>
                    {item.link_url &&
                      (/^https?:\/\//i.test(item.link_url) ? (
                        <a
                          href={item.link_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-[#8C6B1C] hover:underline shrink-0"
                        >
                          <span>Buka</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      ) : (
                        <Link
                          to={item.link_url.startsWith("/") ? item.link_url : `/${item.link_url}`}
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-[#8C6B1C] hover:underline shrink-0"
                        >
                          <span>Buka</span>
                          <ExternalLink className="w-3 h-3" />
                        </Link>
                      ))}
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* Subtle Creator Attribution Footer */}
        <footer className="pt-6 border-t border-[#E8DFC8] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#7A6E60]">
          <p>
            Dirancang &amp; dikembangkan oleh <strong className="text-[#2C2416]">{profile.full_name}</strong> untuk Aesthetic Pondok Indah Dental Clinic.
          </p>
          {!isDeveloper && (
            <Link
              to="/dashboard/developer?tab=profile"
              className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#8C6B1C] hover:underline"
            >
              <Terminal className="w-3.5 h-3.5" />
              <span>Developer Login / Manage Profile</span>
            </Link>
          )}
        </footer>
      </main>
    </div>
  );
}
