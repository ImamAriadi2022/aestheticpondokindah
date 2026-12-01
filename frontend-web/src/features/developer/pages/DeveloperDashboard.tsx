import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, Navigate, useSearchParams } from "react-router";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Code2,
  Compass,
  Database,
  ExternalLink,
  Eye,
  EyeOff,
  FileCode2,
  Globe,
  LayoutDashboard,
  Loader2,
  Lock,
  LogOut,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Search,
  Server,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  UserCog,
  Users,
} from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { toast } from "@/shared/ui/toast";
import { API_BASE } from "@/core/api/apiConfig";
import { clearSession, getSession } from "@/core/auth/services/session";
import { clearSessionStorage, touchSessionLastActive } from "@/core/auth/services/sessionTtl";
import { getDynamicRolePortals, getRedirectPath, normalizeRole, ROLES } from "@/core/permissions/index";
import {
  developerProfileApi,
  type DeveloperPortfolioItemData,
  type DeveloperProfileData,
  type DeveloperSystemOverview,
} from "@/features/developer/services/developerProfileApi";

type DevTab = "overview" | "profile" | "routes";

const PUBLIC_FEATURE_SHORTCUTS = [
  { label: "Beranda Publik", href: "/" },
  { label: "Katalog Layanan", href: "/services" },
  { label: "Daftar & Profil Dokter", href: "/doctors" },
  { label: "Guest Booking Wizard", href: "/booking/new" },
  { label: "Konsultasi Online Guest", href: "/konsultasi" },
  { label: "Promo & Blog", href: "/promo" },
  { label: "Download App", href: "/download" },
  { label: "Halaman /imam-ariadi", href: "/imam-ariadi" },
];

const EMPTY_ITEM_FORM: Omit<DeveloperPortfolioItemData, "id" | "developer_profile_id"> = {
  category: "feature",
  title: "",
  subtitle: "",
  period: "2026",
  description: "",
  tags: [],
  link_url: "",
  sort_order: 1,
  is_published: true,
};

export default function DeveloperDashboard() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTabParam = searchParams.get("tab") as DevTab | null;
  const activeTab: DevTab =
    activeTabParam === "profile" || activeTabParam === "routes" ? activeTabParam : "overview";

  const [sessionState, setSessionState] = useState(() => getSession());
  const session = sessionState;
  const normalizedRole = sessionState ? normalizeRole(sessionState.role) : ROLES.GUEST;
  const isDeveloperAuth = Boolean(sessionState && normalizedRole === ROLES.DEVELOPER);

  // Developer Login Gate state
  const [loginInput, setLoginInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  const rolePortals = useMemo(() => getDynamicRolePortals(), []);

  // System overview state
  const [overview, setOverview] = useState<DeveloperSystemOverview | null>(null);
  const [overviewLoading, setOverviewLoading] = useState(true);
  const [routeSearch, setRouteSearch] = useState("");

  // Profile & Portfolio CRUD state
  const [profileForm, setProfileForm] = useState<DeveloperProfileData | null>(null);
  const [techStackInput, setTechStackInput] = useState("");
  const [avatarBase64, setAvatarBase64] = useState<string | null>(null);
  const [items, setItems] = useState<DeveloperPortfolioItemData[]>([]);
  const [profileLoading, setProfileLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);

  // Item form modal/inline editor state
  const [editingItemId, setEditingItemId] = useState<number | "new" | null>(null);
  const [itemForm, setItemForm] = useState(EMPTY_ITEM_FORM);
  const [itemTagsInput, setItemTagsInput] = useState("");
  const [savingItem, setSavingItem] = useState(false);

  const switchTab = (tab: DevTab) => {
    setSearchParams(tab === "overview" ? {} : { tab });
  };

  const loadData = useCallback(async () => {
    setOverviewLoading(true);
    setProfileLoading(true);

    const [overviewRes, profileRes] = await Promise.allSettled([
      developerProfileApi.getSystemOverview(),
      developerProfileApi.getProfileForEdit(),
    ]);

    if (overviewRes.status === "fulfilled") {
      setOverview(overviewRes.value);
    }
    setOverviewLoading(false);

    if (profileRes.status === "fulfilled") {
      const p = profileRes.value.profile;
      setProfileForm(p);
      setTechStackInput((p.tech_stack || []).join(", "));
      setItems(Array.isArray(profileRes.value.items) ? profileRes.value.items : []);
    }
    setProfileLoading(false);
  }, []);

  useEffect(() => {
    if (isDeveloperAuth) {
      loadData();
    }
  }, [isDeveloperAuth, loadData]);

  const handleDeveloperLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setIsLoggingIn(true);
    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          login: loginInput.trim(),
          password: passwordInput,
          device_name: "developer_command_center",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Email/WhatsApp atau password salah.");
      }

      const userRole = data.user?.role?.toLowerCase?.();
      if (userRole !== "developer") {
        throw new Error(
          "Akses ditolak: Hanya akun Developer yang berhak mengakses Developer Command Center."
        );
      }

      localStorage.setItem("apident:token", data.token);
      localStorage.setItem("apident:user", JSON.stringify(data.user));
      touchSessionLastActive();
      setSessionState(getSession());
      setPasswordInput("");
    } catch (err: any) {
      setLoginError(err?.message || "Terjadi kesalahan saat otentikasi.");
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = () => {
    clearSession();
    clearSessionStorage();
    setSessionState(null);
  };

  const handleAvatarFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      toast({
        variant: "error",
        title: "Ukuran File Terlalu Besar",
        message: "Maksimal ukuran gambar avatar adalah 4 MB.",
      });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setAvatarBase64(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profileForm) return;
    setSavingProfile(true);
    try {
      const parsedTech = techStackInput
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);

      const res = await developerProfileApi.updateProfile({
        ...profileForm,
        tech_stack: parsedTech,
        ...(avatarBase64 ? { avatar_base64: avatarBase64 } : {}),
      });
      setProfileForm(res.profile);
      setTechStackInput((res.profile.tech_stack || []).join(", "));
      setAvatarBase64(null);
      if (Array.isArray(res.items)) setItems(res.items);

      toast({
        variant: "success",
        title: "Profil /imam-ariadi Disimpan",
        message: "Perubahan profil creator berhasil tersimpan ke database.",
      });
    } catch (err: any) {
      toast({
        variant: "error",
        title: "Gagal Menyimpan Profil",
        message: err?.message || "Periksa kembali isian form Anda.",
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const openNewItemEditor = () => {
    setEditingItemId("new");
    setItemForm({
      ...EMPTY_ITEM_FORM,
      sort_order: items.length + 1,
    });
    setItemTagsInput("React, Laravel");
  };

  const openEditItemEditor = (item: DeveloperPortfolioItemData) => {
    setEditingItemId(item.id ?? null);
    setItemForm({
      category: item.category || "feature",
      title: item.title || "",
      subtitle: item.subtitle || "",
      period: item.period || "",
      description: item.description || "",
      tags: Array.isArray(item.tags) ? item.tags : [],
      link_url: item.link_url || "",
      sort_order: item.sort_order ?? 0,
      is_published: Boolean(item.is_published),
    });
    setItemTagsInput((item.tags || []).join(", "));
  };

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemForm.title.trim()) {
      toast({ variant: "error", title: "Validasi", message: "Judul item wajib diisi." });
      return;
    }

    setSavingItem(true);
    const parsedTags = itemTagsInput
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    try {
      if (editingItemId === "new") {
        const res = await developerProfileApi.createItem({
          ...itemForm,
          tags: parsedTags,
        });
        setItems((prev) => [...prev, res.item]);
        toast({ variant: "success", title: "Item Ditambahkan", message: res.message });
      } else if (typeof editingItemId === "number") {
        const res = await developerProfileApi.updateItem(editingItemId, {
          ...itemForm,
          tags: parsedTags,
        });
        setItems((prev) => prev.map((it) => (it.id === editingItemId ? res.item : it)));
        toast({ variant: "success", title: "Item Diperbarui", message: res.message });
      }
      setEditingItemId(null);
    } catch (err: any) {
      toast({
        variant: "error",
        title: "Gagal Menyimpan Item",
        message: err?.message || "Terjadi kesalahan saat menyimpan item.",
      });
    } finally {
      setSavingItem(false);
    }
  };

  const handleDeleteItem = async (item: DeveloperPortfolioItemData) => {
    if (!item.id) return;
    if (!window.confirm(`Hapus item "${item.title}" dari halaman /imam-ariadi?`)) {
      return;
    }
    try {
      await developerProfileApi.deleteItem(item.id);
      setItems((prev) => prev.filter((it) => it.id !== item.id));
      toast({ variant: "success", title: "Item Dihapus", message: "Item portofolio telah dihapus." });
    } catch (err: any) {
      toast({
        variant: "error",
        title: "Gagal Menghapus Item",
        message: err?.message || "Terjadi kesalahan.",
      });
    }
  };

  const filteredRouteGroups = useMemo(() => {
    const groups = overview?.route_groups ?? [];
    const q = routeSearch.trim().toLowerCase();
    if (!q) return groups;
    return groups
      .map((g) => ({
        ...g,
        endpoints: g.endpoints.filter(
          (ep) =>
            ep.uri.toLowerCase().includes(q) ||
            g.module.toLowerCase().includes(q) ||
            ep.methods.join(" ").toLowerCase().includes(q)
        ),
      }))
      .filter((g) => g.endpoints.length > 0);
  }, [overview, routeSearch]);

  if (sessionState && normalizedRole !== ROLES.DEVELOPER) {
    return <Navigate to={getRedirectPath(normalizedRole)} replace />;
  }

  if (!isDeveloperAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#1A1612] via-[#2A241E] to-[#120F0D] p-6 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-[#C9A24A]/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-[#C9A24A]/10 rounded-full blur-3xl pointer-events-none" />

        <div className="w-full max-w-md bg-[#1A1612]/90 backdrop-blur-xl border border-[#C9A24A]/30 rounded-3xl p-8 shadow-2xl relative z-10">
          <div className="text-center mb-6">
            <img
              src="/logo/logo-vertikal.webp"
              alt="Aesthetic Pondok Indah"
              className="h-16 mx-auto mb-3 object-contain"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = "/logo/Logo-vertikal.png";
              }}
            />
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#C9A24A]/15 border border-[#C9A24A]/40 text-[#E8D4A2] text-xs font-bold uppercase tracking-wider">
              <Lock className="w-3.5 h-3.5 text-[#C9A24A]" />
              <span>Developer Command Center</span>
            </div>
            <h1 className="text-2xl font-bold text-white mt-3 font-serif">Developer Login</h1>
            <p className="text-xs text-stone-400 mt-1">
              Masuk dengan akun Developer untuk mengakses pusat kendali lintas role &amp; CRUD halaman{" "}
              <code className="text-[#E8D4A2]">/imam-ariadi</code>.
            </p>
          </div>

          {loginError && (
            <div className="mb-5 p-3 rounded-xl bg-red-500/15 border border-red-500 text-red-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
              <span>{loginError}</span>
            </div>
          )}

          <form onSubmit={handleDeveloperLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#E8D4A2] mb-1.5">
                Email atau WhatsApp Developer
              </label>
              <input
                type="text"
                value={loginInput}
                onChange={(e) => setLoginInput(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-white/5 border border-stone-700 text-white placeholder-stone-500 text-sm focus:outline-none focus:border-[#C9A24A] focus:ring-2 focus:ring-[#C9A24A]/20 transition"
                placeholder="email@domain.com atau +628..."
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#E8D4A2] mb-1.5">
                Password Developer
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-white/5 border border-stone-700 text-white placeholder-stone-500 text-sm focus:outline-none focus:border-[#C9A24A] focus:ring-2 focus:ring-[#C9A24A]/20 transition pr-11"
                  placeholder="Masukkan password..."
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-white transition p-1 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoggingIn}
              className="w-full mt-2 py-3.5 px-4 rounded-xl bg-gradient-to-r from-[#C9A24A] to-[#A8843A] text-white font-bold text-sm shadow-lg shadow-[#C9A24A]/25 hover:brightness-110 active:scale-[0.99] transition disabled:opacity-50 cursor-pointer"
            >
              {isLoggingIn ? "Memverifikasi..." : "Masuk ke Developer Center"}
            </button>
          </form>

          <div className="mt-6 pt-4 border-t border-stone-800 flex items-center justify-between text-xs">
            <Link to="/" className="inline-flex items-center gap-1.5 text-stone-400 hover:text-[#C9A24A] transition">
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Beranda Klinik</span>
            </Link>
            <Link to="/imam-ariadi" className="text-[#E8D4A2] hover:underline font-semibold">
              Lihat /imam-ariadi
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#2C2416] pb-24">
      {/* Top Developer Command Header */}
      <header className="sticky top-0 z-40 bg-[#1C1710] text-white border-b border-[#C59E3F]/30 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#C59E3F] to-[#8C6B1C] flex items-center justify-center text-[#1C1710] shadow-inner">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm sm:text-base font-black tracking-tight">
                  Developer Command Center
                </h1>
                <span className="px-2 py-0.5 rounded-full bg-[#C59E3F]/20 border border-[#C59E3F]/50 text-[#F6E2A5] text-[10px] font-extrabold uppercase">
                  Super-Role
                </span>
              </div>
              <p className="text-[11px] text-white/70">
                Pusat kendali terpusat lintas semua aktor &amp; CRUD halaman <code>/imam-ariadi</code>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <span className="hidden md:inline-flex items-center gap-1.5 text-xs text-white/80 bg-white/10 px-3 py-1.5 rounded-xl">
              <Code2 className="w-3.5 h-3.5 text-[#E5BD57]" />
              {session?.name || "Developer"}
            </span>
            <Link
              to="/imam-ariadi"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#C59E3F] text-[#1C1710] text-xs font-extrabold hover:bg-[#D9B454] transition"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Lihat /imam-ariadi</span>
            </Link>
            <Link
              to="/docs-api"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition"
            >
              <FileCode2 className="w-3.5 h-3.5" />
              <span>API Docs</span>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-500/20 border border-red-400/50 text-red-200 hover:bg-red-500 hover:text-white text-xs font-bold transition cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Keluar</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center gap-2 border-t border-white/10 overflow-x-auto">
          <button
            type="button"
            onClick={() => switchTab("overview")}
            className={`py-2.5 px-3 text-xs font-bold border-b-2 transition whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
              activeTab === "overview"
                ? "border-[#E5BD57] text-[#F6E2A5]"
                : "border-transparent text-white/70 hover:text-white"
            }`}
          >
            <Compass className="w-3.5 h-3.5" />
            <span>Pusat Akses Fitur (All Roles)</span>
          </button>
          <button
            type="button"
            onClick={() => switchTab("profile")}
            className={`py-2.5 px-3 text-xs font-bold border-b-2 transition whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
              activeTab === "profile"
                ? "border-[#E5BD57] text-[#F6E2A5]"
                : "border-transparent text-white/70 hover:text-white"
            }`}
          >
            <UserCog className="w-3.5 h-3.5" />
            <span>CRUD Profil /imam-ariadi</span>
          </button>
          <button
            type="button"
            onClick={() => switchTab("routes")}
            className={`py-2.5 px-3 text-xs font-bold border-b-2 transition whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
              activeTab === "routes"
                ? "border-[#E5BD57] text-[#F6E2A5]"
                : "border-transparent text-white/70 hover:text-white"
            }`}
          >
            <Server className="w-3.5 h-3.5" />
            <span>Auto-Discovered API ({overview?.total_routes ?? "..."})</span>
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* ==================== TAB 1: OVERVIEW (CENTERED PORTALS) ==================== */}
        {activeTab === "overview" && (
          <>
            {/* KPI Summary */}
            <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white rounded-2xl p-4 border border-[#EDE3CE] shadow-xs">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#8C7B63]">
                  Mode Otorisasi
                </p>
                <p className="text-lg font-black text-[#166534] mt-1">Bypass Super-Role</p>
                <p className="text-[11px] text-[#7A6E60] mt-1">
                  Otomatis akses fitur &amp; route baru di masa depan
                </p>
              </div>
              <div className="bg-white rounded-2xl p-4 border border-[#EDE3CE] shadow-xs">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#8C7B63]">
                  Total Endpoint API
                </p>
                <p className="text-2xl font-black text-[#2C2416] mt-1">
                  {overviewLoading ? "..." : overview?.total_routes ?? 0}
                </p>
                <p className="text-[11px] text-[#7A6E60] mt-1">
                  Dalam {overview?.total_modules ?? 0} modul aktif
                </p>
              </div>
              <div className="bg-white rounded-2xl p-4 border border-[#EDE3CE] shadow-xs">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#8C7B63]">
                  Total Akun Terdaftar
                </p>
                <p className="text-2xl font-black text-[#2C2416] mt-1">
                  {overviewLoading ? "..." : (overview?.total_users ?? 0).toLocaleString("id-ID")}
                </p>
                <p className="text-[11px] text-[#7A6E60] mt-1">
                  Lintas seluruh role pengguna
                </p>
              </div>
              <div className="bg-white rounded-2xl p-4 border border-[#EDE3CE] shadow-xs">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#8C7B63]">
                  Runtime Server
                </p>
                <p className="text-sm font-black text-[#2C2416] mt-1">
                  PHP {overview?.environment?.php_version || "8.x"} &bull; Laravel{" "}
                  {overview?.environment?.laravel_version || "12"}
                </p>
                <p className="text-[11px] text-[#8C6B1C] font-semibold mt-1 uppercase">
                  ENV: {overview?.environment?.app_env || "production"}
                </p>
              </div>
            </section>

            {/* Future-proof Auto-Aggregated Role Portals */}
            <section className="space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="text-base sm:text-lg font-black text-[#2C2416]">
                    Akses Langsung Semua Portal &amp; Aktor (Dinamis Otomatis)
                  </h2>
                  <p className="text-xs text-[#7A6E60]">
                    Seluruh portal di bawah dihasilkan otomatis dari registry sistem. Role atau menu baru di masa depan langsung tampil di sini.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={loadData}
                  className="self-start sm:self-auto rounded-xl border-[#D9C79E] text-xs font-bold cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
                  Muat Ulang
                </Button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {rolePortals.map((portal) => (
                  <div
                    key={portal.role}
                    className="bg-white rounded-2xl border border-[#EDE3CE] shadow-xs p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="w-8 h-8 rounded-xl bg-[#FAF4E8] border border-[#E8D5A7] flex items-center justify-center text-[#8C6B1C]">
                            {portal.role === "clinic" ? (
                              <LayoutDashboard className="w-4 h-4" />
                            ) : (
                              <Users className="w-4 h-4" />
                            )}
                          </span>
                          <div>
                            <h3 className="text-sm font-extrabold text-[#2C2416]">{portal.label}</h3>
                            <p className="text-[10px] font-mono text-[#8C7B63]">
                              role: {portal.role} &bull; {portal.links.length} rute
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
                        {portal.links.map((item) => (
                          <Link
                            key={`${portal.role}-${item.href}`}
                            to={item.href}
                            className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#FAF8F5] hover:bg-[#F3EBD8] border border-[#EFE6D2] text-xs font-semibold text-[#3E3221] transition"
                          >
                            <span className="truncate">{item.label}</span>
                            <ArrowRight className="w-3.5 h-3.5 text-[#8C6B1C] shrink-0" />
                          </Link>
                        ))}
                      </div>
                    </div>

                    <Link
                      to={portal.defaultHref}
                      className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#C9A24A] to-[#8C6B1C] hover:from-[#B8943F] hover:to-[#735614] text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs transition"
                    >
                      <span>Masuk Portal {portal.label}</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                ))}
              </div>
            </section>

            {/* Public & Developer Shortcuts */}
            <section className="bg-white rounded-2xl border border-[#EDE3CE] p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-extrabold text-[#2C2416] flex items-center gap-2">
                  <Globe className="w-4 h-4 text-[#8C6B1C]" />
                  <span>Pintasan Halaman Publik &amp; Developer Tools</span>
                </h2>
                <button
                  type="button"
                  onClick={() => switchTab("profile")}
                  className="text-xs font-bold text-[#8C6B1C] hover:underline cursor-pointer"
                >
                  Kelola CRUD /imam-ariadi &rarr;
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {PUBLIC_FEATURE_SHORTCUTS.map((sc) => (
                  <Link
                    key={sc.href}
                    to={sc.href}
                    className="px-3.5 py-2.5 rounded-xl bg-[#FAF8F5] hover:bg-[#F3EBD8] border border-[#EDE3CE] text-xs font-bold text-[#2C2416] flex items-center justify-between gap-2 transition"
                  >
                    <span className="truncate">{sc.label}</span>
                    <ExternalLink className="w-3.5 h-3.5 text-[#8C6B1C] shrink-0" />
                  </Link>
                ))}
              </div>
            </section>
          </>
        )}

        {/* ==================== TAB 2: CRUD /imam-ariadi ==================== */}
        {activeTab === "profile" && (
          <div className="space-y-6">
            {profileLoading && !profileForm ? (
              <div className="bg-white rounded-2xl p-12 border border-[#EDE3CE] flex flex-col items-center gap-2">
                <Loader2 className="w-7 h-7 animate-spin text-[#C59E3F]" />
                <p className="text-xs text-[#7A6E60]">Memuat data profil /imam-ariadi...</p>
              </div>
            ) : (
              profileForm && (
                <>
                  {/* Main Profile Form */}
                  <form
                    onSubmit={handleSaveProfile}
                    className="bg-white rounded-3xl border border-[#EDE3CE] p-5 sm:p-7 shadow-xs space-y-5"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#F3ECE0]">
                      <div>
                        <h2 className="text-base sm:text-lg font-black text-[#2C2416]">
                          Editor Profil &amp; Copywriting <code>/imam-ariadi</code>
                        </h2>
                        <p className="text-xs text-[#7A6E60]">
                          Semua perubahan disimpan ke database dan langsung tampil pada route publik <code>/imam-ariadi</code>.
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Link
                          to="/imam-ariadi"
                          className="px-3.5 py-2 rounded-xl border border-[#D9C79E] text-[#8C6B1C] text-xs font-bold hover:bg-[#FAF4E8] inline-flex items-center gap-1.5"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>Preview Halaman</span>
                        </Link>
                        <Button
                          type="submit"
                          disabled={savingProfile}
                          className="bg-[#8C6B1C] hover:bg-[#735614] text-white font-bold text-xs rounded-xl px-4 h-9 cursor-pointer"
                        >
                          {savingProfile ? (
                            <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                          ) : (
                            <Save className="w-3.5 h-3.5 mr-1.5" />
                          )}
                          Simpan Profil
                        </Button>
                      </div>
                    </div>

                    {/* Avatar Upload + Basic Fields */}
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
                      <div className="md:col-span-3 flex flex-col items-center gap-3 p-4 rounded-2xl bg-[#FAF8F5] border border-[#EDE3CE]">
                        <div className="w-24 h-24 rounded-2xl overflow-hidden bg-white border border-[#D9C79E] flex items-center justify-center">
                          {avatarBase64 || profileForm.avatar_url ? (
                            <img
                              src={avatarBase64 || profileForm.avatar_url || ""}
                              alt="Avatar Preview"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <Users className="w-8 h-8 text-[#C59E3F]" />
                          )}
                        </div>
                        <label className="w-full">
                          <span className="w-full py-2 px-3 rounded-xl bg-white border border-[#D9C79E] hover:bg-[#F3EBD8] text-xs font-bold text-[#8C6B1C] flex items-center justify-center gap-1.5 cursor-pointer transition">
                            <Upload className="w-3.5 h-3.5" />
                            <span>Unggah Foto</span>
                          </span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={handleAvatarFileChange}
                          />
                        </label>
                        <Input
                          value={profileForm.avatar_url || ""}
                          onChange={(e) =>
                            setProfileForm({ ...profileForm, avatar_url: e.target.value })
                          }
                          placeholder="atau URL foto..."
                          className="text-xs h-8"
                        />
                      </div>

                      <div className="md:col-span-9 grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-bold text-[#4A3F35] mb-1">
                            Nama Lengkap *
                          </label>
                          <Input
                            required
                            value={profileForm.full_name}
                            onChange={(e) =>
                              setProfileForm({ ...profileForm, full_name: e.target.value })
                            }
                            placeholder="Imam Ariadi"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-[#4A3F35] mb-1">
                            Jabatan / Role Title *
                          </label>
                          <Input
                            required
                            value={profileForm.role_title}
                            onChange={(e) =>
                              setProfileForm({ ...profileForm, role_title: e.target.value })
                            }
                            placeholder="Full-Stack Software Engineer"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="block text-xs font-bold text-[#4A3F35] mb-1">
                            Headline Copywriting (Pernyataan Pembuat Website) *
                          </label>
                          <Input
                            required
                            value={profileForm.headline}
                            onChange={(e) =>
                              setProfileForm({ ...profileForm, headline: e.target.value })
                            }
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-[#4A3F35] mb-1">Email</label>
                          <Input
                            type="email"
                            value={profileForm.email || ""}
                            onChange={(e) =>
                              setProfileForm({ ...profileForm, email: e.target.value })
                            }
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-[#4A3F35] mb-1">
                            WhatsApp / Telepon
                          </label>
                          <Input
                            value={profileForm.whatsapp || ""}
                            onChange={(e) =>
                              setProfileForm({
                                ...profileForm,
                                whatsapp: e.target.value,
                                phone: e.target.value,
                              })
                            }
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-[#4A3F35] mb-1">
                            Domisili / Kota
                          </label>
                          <Input
                            value={profileForm.location || ""}
                            onChange={(e) =>
                              setProfileForm({ ...profileForm, location: e.target.value })
                            }
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-[#4A3F35] mb-1">
                            GitHub URL
                          </label>
                          <Input
                            value={profileForm.github_url || ""}
                            onChange={(e) =>
                              setProfileForm({ ...profileForm, github_url: e.target.value })
                            }
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-[#4A3F35] mb-1">
                            LinkedIn URL
                          </label>
                          <Input
                            value={profileForm.linkedin_url || ""}
                            onChange={(e) =>
                              setProfileForm({ ...profileForm, linkedin_url: e.target.value })
                            }
                            placeholder="https://linkedin.com/in/..."
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-[#4A3F35] mb-1">
                            Instagram URL
                          </label>
                          <Input
                            value={profileForm.instagram_url || ""}
                            onChange={(e) =>
                              setProfileForm({ ...profileForm, instagram_url: e.target.value })
                            }
                            placeholder="https://instagram.com/..."
                          />
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-[#4A3F35] mb-1">
                          Story / Copywriting Pembuatan Website *
                        </label>
                        <textarea
                          required
                          rows={5}
                          value={profileForm.story}
                          onChange={(e) =>
                            setProfileForm({ ...profileForm, story: e.target.value })
                          }
                          className="w-full rounded-xl border border-input bg-background px-3 py-2 text-xs leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#C59E3F]"
                        />
                      </div>
                      <div className="space-y-3">
                        <div>
                          <label className="block text-xs font-bold text-[#4A3F35] mb-1">
                            Biografi Singkat
                          </label>
                          <textarea
                            rows={3}
                            value={profileForm.bio || ""}
                            onChange={(e) =>
                              setProfileForm({ ...profileForm, bio: e.target.value })
                            }
                            className="w-full rounded-xl border border-input bg-background px-3 py-2 text-xs leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#C59E3F]"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-[#4A3F35] mb-1">
                            Tech Stack (pisahkan dengan koma)
                          </label>
                          <Input
                            value={techStackInput}
                            onChange={(e) => setTechStackInput(e.target.value)}
                            placeholder="Laravel 12, React 19, TypeScript, MySQL"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Highlights Editor */}
                    <div className="space-y-2 pt-2 border-t border-[#F3ECE0]">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-bold text-[#4A3F35]">
                          Metrik Sorotan (Highlights Cards)
                        </label>
                        <button
                          type="button"
                          onClick={() =>
                            setProfileForm({
                              ...profileForm,
                              highlights: [
                                ...(profileForm.highlights || []),
                                { label: "Metrik Baru", value: "Nilai" },
                              ],
                            })
                          }
                          className="text-[11px] font-bold text-[#8C6B1C] hover:underline cursor-pointer"
                        >
                          + Tambah Highlight
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                        {(profileForm.highlights || []).map((hl, idx) => (
                          <div
                            key={idx}
                            className="p-3 rounded-xl bg-[#FAF8F5] border border-[#EDE3CE] space-y-2 relative"
                          >
                            <Input
                              value={hl.label}
                              onChange={(e) => {
                                const next = [...(profileForm.highlights || [])];
                                next[idx] = { ...hl, label: e.target.value };
                                setProfileForm({ ...profileForm, highlights: next });
                              }}
                              placeholder="Label"
                              className="h-8 text-xs"
                            />
                            <Input
                              value={hl.value}
                              onChange={(e) => {
                                const next = [...(profileForm.highlights || [])];
                                next[idx] = { ...hl, value: e.target.value };
                                setProfileForm({ ...profileForm, highlights: next });
                              }}
                              placeholder="Nilai"
                              className="h-8 text-xs font-bold"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const next = (profileForm.highlights || []).filter((_, i) => i !== idx);
                                setProfileForm({ ...profileForm, highlights: next });
                              }}
                              className="text-[10px] font-bold text-red-600 hover:underline cursor-pointer"
                            >
                              Hapus
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </form>

                  {/* Portfolio / Built Modules CRUD */}
                  <section className="bg-white rounded-3xl border border-[#EDE3CE] p-5 sm:p-7 shadow-xs space-y-5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <h3 className="text-base font-black text-[#2C2416]">
                          CRUD Item Portofolio &amp; Modul Karya
                        </h3>
                        <p className="text-xs text-[#7A6E60]">
                          Tambah, ubah, atau hapus daftar proyek, fitur, pengalaman, dan sertifikasi yang tampil di <code>/imam-ariadi</code>.
                        </p>
                      </div>
                      <Button
                        type="button"
                        onClick={openNewItemEditor}
                        className="bg-[#2C2416] hover:bg-[#3F331F] text-[#F6E2A5] text-xs font-bold rounded-xl h-9 px-4 cursor-pointer self-start sm:self-auto"
                      >
                        <Plus className="w-4 h-4 mr-1.5" />
                        Tambah Item Baru
                      </Button>
                    </div>

                    {/* Inline Create/Edit Form */}
                    {editingItemId !== null && (
                      <form
                        onSubmit={handleSaveItem}
                        className="p-5 rounded-2xl bg-[#FAF8F5] border-2 border-[#C59E3F]/50 space-y-4"
                      >
                        <div className="flex items-center justify-between">
                          <h4 className="text-sm font-extrabold text-[#2C2416]">
                            {editingItemId === "new" ? "Tambah Item Portofolio Baru" : "Edit Item Portofolio"}
                          </h4>
                          <button
                            type="button"
                            onClick={() => setEditingItemId(null)}
                            className="text-xs font-bold text-[#7A6E60] hover:text-[#2C2416] cursor-pointer"
                          >
                            Batal
                          </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div>
                            <label className="block text-xs font-bold mb-1">Kategori</label>
                            <select
                              value={itemForm.category}
                              onChange={(e) => setItemForm({ ...itemForm, category: e.target.value })}
                              className="w-full h-9 rounded-xl border border-input bg-white px-3 text-xs"
                            >
                              <option value="feature">Fitur Utama Website</option>
                              <option value="project">Arsitektur &amp; Integrasi</option>
                              <option value="experience">Pengalaman</option>
                              <option value="certification">Sertifikasi</option>
                            </select>
                          </div>
                          <div className="sm:col-span-2">
                            <label className="block text-xs font-bold mb-1">Judul *</label>
                            <Input
                              required
                              value={itemForm.title}
                              onChange={(e) => setItemForm({ ...itemForm, title: e.target.value })}
                              placeholder="Contoh: Integrasi Pembayaran DOKU Checkout API"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-bold mb-1">Subjudul</label>
                            <Input
                              value={itemForm.subtitle || ""}
                              onChange={(e) => setItemForm({ ...itemForm, subtitle: e.target.value })}
                              placeholder="Subjudul / Modul"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-bold mb-1">Tahun / Periode</label>
                            <Input
                              value={itemForm.period || ""}
                              onChange={(e) => setItemForm({ ...itemForm, period: e.target.value })}
                              placeholder="2026"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-bold mb-1">Tautan (opsional)</label>
                            <Input
                              value={itemForm.link_url || ""}
                              onChange={(e) => setItemForm({ ...itemForm, link_url: e.target.value })}
                              placeholder="/booking/new atau https://..."
                            />
                          </div>
                          <div className="sm:col-span-2">
                            <label className="block text-xs font-bold mb-1">Tags (pisahkan koma)</label>
                            <Input
                              value={itemTagsInput}
                              onChange={(e) => setItemTagsInput(e.target.value)}
                              placeholder="Laravel, React, DOKU API"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-bold mb-1">Urutan Tampil</label>
                            <Input
                              type="number"
                              value={itemForm.sort_order}
                              onChange={(e) =>
                                setItemForm({ ...itemForm, sort_order: Number(e.target.value) || 0 })
                              }
                            />
                          </div>
                          <div className="sm:col-span-3">
                            <label className="block text-xs font-bold mb-1">Deskripsi</label>
                            <textarea
                              rows={3}
                              value={itemForm.description || ""}
                              onChange={(e) =>
                                setItemForm({ ...itemForm, description: e.target.value })
                              }
                              className="w-full rounded-xl border border-input bg-white px-3 py-2 text-xs"
                            />
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                            <input
                              type="checkbox"
                              checked={itemForm.is_published}
                              onChange={(e) =>
                                setItemForm({ ...itemForm, is_published: e.target.checked })
                              }
                            />
                            <span>Tampilkan secara publik di /imam-ariadi</span>
                          </label>
                          <Button
                            type="submit"
                            disabled={savingItem}
                            className="bg-[#8C6B1C] hover:bg-[#735614] text-white text-xs font-bold rounded-xl px-4 h-9 cursor-pointer"
                          >
                            {savingItem && <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />}
                            Simpan Item
                          </Button>
                        </div>
                      </form>
                    )}

                    {/* Portfolio Items List */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {items.map((item) => (
                        <div
                          key={item.id ?? item.title}
                          className="p-4 rounded-2xl border border-[#EDE3CE] bg-[#FAF8F5] flex flex-col justify-between gap-3"
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2 mb-1">
                              <span className="px-2 py-0.5 rounded-full bg-white border border-[#E8D5A7] text-[10px] font-bold text-[#8C6B1C] uppercase">
                                {item.category}
                              </span>
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                  item.is_published
                                    ? "bg-emerald-50 text-emerald-700"
                                    : "bg-gray-200 text-gray-600"
                                }`}
                              >
                                {item.is_published ? "Publik" : "Draft"}
                              </span>
                            </div>
                            <h4 className="text-sm font-extrabold text-[#2C2416]">{item.title}</h4>
                            {item.subtitle && (
                              <p className="text-xs font-semibold text-[#8C6B1C]">{item.subtitle}</p>
                            )}
                            {item.description && (
                              <p className="text-xs text-[#5C5040] mt-1.5 line-clamp-3">
                                {item.description}
                              </p>
                            )}
                          </div>

                          <div className="flex items-center justify-between pt-2 border-t border-[#EAE1CC]">
                            <span className="text-[10px] text-[#8C7B63]">
                              Urutan #{item.sort_order}
                            </span>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => openEditItemEditor(item)}
                                className="px-2.5 py-1 rounded-lg bg-white border border-[#D9C79E] hover:bg-[#F3EBD8] text-xs font-bold text-[#8C6B1C] inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Pencil className="w-3 h-3" />
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteItem(item)}
                                className="px-2.5 py-1 rounded-lg bg-red-50 border border-red-200 hover:bg-red-100 text-xs font-bold text-red-700 inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Trash2 className="w-3 h-3" />
                                Hapus
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                </>
              )
            )}
          </div>
        )}

        {/* ==================== TAB 3: AUTO-DISCOVERED LIVE API ==================== */}
        {activeTab === "routes" && (
          <section className="bg-white rounded-3xl border border-[#EDE3CE] p-5 sm:p-6 shadow-xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-black text-[#2C2416] flex items-center gap-2">
                  <Database className="w-4 h-4 text-[#8C6B1C]" />
                  <span>Auto-Discovered Backend Routes</span>
                </h2>
                <p className="text-xs text-[#7A6E60]">
                  Dibaca langsung dari router Laravel secara real-time. Setiap endpoint baru di masa depan otomatis terdaftar &amp; dapat diakses oleh Developer Mode.
                </p>
              </div>
              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 text-[#8C7B63] absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  value={routeSearch}
                  onChange={(e) => setRouteSearch(e.target.value)}
                  placeholder="Cari endpoint / modul..."
                  className="pl-8 h-9 text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {filteredRouteGroups.map((group) => (
                <div
                  key={group.module}
                  className="rounded-2xl border border-[#EDE3CE] bg-[#FAF8F5] p-4 space-y-2.5"
                >
                  <div className="flex items-center justify-between border-b border-[#E8DEC7] pb-2">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-[#2C2416]">
                      /{group.module}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-white border border-[#D9C79E] text-[10px] font-bold text-[#8C6B1C]">
                      {group.count} endpoint
                    </span>
                  </div>
                  <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                    {group.endpoints.map((ep, idx) => (
                      <div
                        key={`${ep.uri}-${idx}`}
                        className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-white border border-[#F0E6D3] text-[11px] font-mono"
                      >
                        <span className="px-1.5 py-0.5 rounded bg-[#2C2416] text-[#F6E2A5] text-[10px] font-bold shrink-0">
                          {ep.methods.join("|")}
                        </span>
                        <span className="truncate text-[#3E3221]">{ep.uri}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
