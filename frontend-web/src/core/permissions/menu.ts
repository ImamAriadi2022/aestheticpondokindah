import type { LucideIcon } from "lucide-react";
import {
  LayoutDashboard,
  Calendar,
  Users,
  FileText,
  AlertCircle,
  Settings,
  BookOpen,
  Terminal,
  UserCog,
  Sparkles,
  ShieldCheck,
} from "lucide-react";
import { ROLES, ROLE_LABELS, type AppRole } from "@/core/permissions/roles";

export interface MenuItem {
  label: string;
  icon: LucideIcon;
  href: string;
  badge?: number;
  submenu?: { label: string; href: string }[];
}

export interface AppMenu {
  root: Record<Exclude<AppRole, "guest">, MenuItem[]>;
}

export const SETTINGS_SUBMENU: MenuItem["submenu"] = [
  { label: "Pengaturan Umum", href: "/dashboard/clinic?tab=settings&sub=general" },
  { label: "Pengaturan Beranda", href: "/dashboard/clinic?tab=etalase-beranda" },
  { label: "Pengaturan Tentang", href: "/dashboard/clinic?tab=etalase-tentang" },
];

export const CONTENT_SUBMENU: MenuItem["submenu"] = [
  { label: "Blog", href: "/dashboard/clinic?tab=content-blog" },
  { label: "Promo", href: "/dashboard/clinic?tab=content-promo" },
  { label: "Pop Up", href: "/dashboard/clinic?tab=content-popup" },
  { label: "Galeri", href: "/dashboard/clinic?tab=content-gallery" },
  { label: "Testimoni", href: "/dashboard/clinic?tab=content-testimonials" },
  { label: "Daftar Aplikasi Mobile", href: "/dashboard/clinic?tab=content-download" },
];

export const BOOKING_SUBMENU: MenuItem["submenu"] = [
  { label: "Booking", href: "/dashboard/clinic?tab=reservasi" },
  { label: "Konsultasi", href: "/dashboard/clinic?tab=konsultasi" },
  { label: "Pengaduan", href: "/dashboard/clinic?tab=pengaduan" },
  { label: "Layanan", href: "/dashboard/clinic?tab=treatments" },
];

export const USER_MANAGEMENT_SUBMENU: MenuItem["submenu"] = [
  { label: "Pengguna", href: "/dashboard/clinic?tab=users" },
  { label: "Dokter", href: "/dashboard/clinic?tab=doctors" },
  { label: "Membership", href: "/dashboard/clinic/membership" },
];

export const MENU: AppMenu = {
  root: {
    [ROLES.USER]: [
      { label: "Dashboard", icon: LayoutDashboard, href: "/dashboard/user" },
      { label: "Konsultasi", icon: Calendar, href: "/dashboard/user?tab=konsultasi" },
      { label: "Pengaduan", icon: AlertCircle, href: "/dashboard/user?tab=pengaduan" },
      { label: "Panduan Pasien", icon: BookOpen, href: "/dashboard/user?tab=panduan" },
    ],
    [ROLES.CLINIC]: [
      { label: "Dashboard", icon: LayoutDashboard, href: "/dashboard/clinic" },
      {
        label: "Sistem Booking",
        icon: Calendar,
        href: "/dashboard/clinic?tab=reservasi",
        submenu: BOOKING_SUBMENU,
      },
      {
        label: "Konten",
        icon: FileText,
        href: "/dashboard/clinic?tab=content-blog",
        submenu: CONTENT_SUBMENU,
      },
      {
        label: "Kelola Pengguna",
        icon: Users,
        href: "/dashboard/clinic?tab=users",
        submenu: USER_MANAGEMENT_SUBMENU,
      },
      {
        label: "Pengaturan",
        icon: Settings,
        href: "/dashboard/clinic?tab=settings",
        submenu: SETTINGS_SUBMENU,
      },
      {
        label: "Panduan Admin",
        icon: BookOpen,
        href: "/dashboard/clinic?tab=panduan",
      },
    ],
    [ROLES.DOCTOR]: [
      { label: "Dashboard", icon: LayoutDashboard, href: "/dashboard/doctor" },
    ],
    [ROLES.DEVELOPER]: [
      { label: "Developer Center", icon: Terminal, href: "/dashboard/developer" },
      { label: "CRUD /imam-ariadi", icon: UserCog, href: "/dashboard/developer?tab=profile" },
      { label: "REST API Docs", icon: FileText, href: "/docs-api" },
      { label: "Profil Creator", icon: Sparkles, href: "/imam-ariadi" },
    ],
  },
};

export interface DynamicRolePortal {
  role: string;
  label: string;
  defaultHref: string;
  links: { label: string; href: string }[];
}

/**
 * Dynamically aggregates every role and menu defined in MENU.root (excluding developer).
 * Any future role/menu added by another developer automatically appears for Developer Mode.
 */
export function getDynamicRolePortals(): DynamicRolePortal[] {
  const portals: DynamicRolePortal[] = [];

  for (const [roleKey, roleMenus] of Object.entries(MENU.root)) {
    if (roleKey === ROLES.DEVELOPER || !Array.isArray(roleMenus) || roleMenus.length === 0) {
      continue;
    }

    const links: { label: string; href: string }[] = [];
    const seen = new Set<string>();

    for (const item of roleMenus) {
      if (item.href && !seen.has(item.href)) {
        seen.add(item.href);
        links.push({ label: item.label, href: item.href });
      }
      if (Array.isArray(item.submenu)) {
        for (const sub of item.submenu) {
          if (sub.href && !seen.has(sub.href)) {
            seen.add(sub.href);
            links.push({ label: sub.label, href: sub.href });
          }
        }
      }
    }

    const roleLabel = ROLE_LABELS[roleKey as AppRole] || roleKey;
    portals.push({
      role: roleKey,
      label: roleLabel,
      defaultHref: links[0]?.href || `/dashboard/${roleKey}`,
      links,
    });
  }

  return portals;
}

export function getMenuItems(role: Exclude<AppRole, "guest">): MenuItem[] {
  const base = MENU.root[role] ?? [];
  if (role !== ROLES.DEVELOPER) {
    return base;
  }

  // Developer Mode auto-inherits all role menus dynamically (future-proof)
  const inheritedGroups: MenuItem[] = getDynamicRolePortals().map((portal) => ({
    label: `Portal ${portal.label}`,
    icon: ShieldCheck,
    href: portal.defaultHref,
    submenu: portal.links,
  }));

  return [...base, ...inheritedGroups];
}
