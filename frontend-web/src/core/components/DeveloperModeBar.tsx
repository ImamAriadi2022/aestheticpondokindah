import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import {
  ChevronDown,
  ChevronUp,
  Code2,
  ExternalLink,
  FileCode2,
  Globe,
  ShieldCheck,
  Terminal,
} from "lucide-react";
import { getSession } from "@/core/auth/services/session";
import { getDynamicRolePortals, normalizeRole, ROLES } from "@/core/permissions/index";

export default function DeveloperModeBar() {
  const location = useLocation();
  const navigate = useNavigate();
  const [isDeveloper, setIsDeveloper] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    const session = getSession();
    const role = normalizeRole((session as { role?: string | null } | null)?.role);
    setIsDeveloper(role === ROLES.DEVELOPER);
  }, [location.pathname, location.search]);

  if (!isDeveloper) {
    return null;
  }

  const portals = getDynamicRolePortals();
  const pathname = location.pathname;

  const portalLabelMap: Record<string, string> = {
    clinic: "Admin Klinik",
    doctor: "Dokter",
    user: "Pasien",
  };

  if (collapsed) {
    return (
      <div className="fixed bottom-4 left-4 z-[9990] pointer-events-auto">
        <button
          type="button"
          onClick={() => setCollapsed(false)}
          className="flex items-center gap-2 px-3.5 py-2 rounded-full bg-[#1C1710] text-[#F5E1A4] border border-[#C59E3F]/60 shadow-xl hover:bg-[#2C2416] transition-all text-xs font-bold cursor-pointer"
          title="Buka Bar Navigasi Developer Mode"
        >
          <Terminal className="w-3.5 h-3.5 text-[#E3B94E]" />
          <span>Dev Mode</span>
          <ChevronUp className="w-3.5 h-3.5 opacity-80" />
        </button>
      </div>
    );
  }

  return (
    <div
      className="fixed bottom-3 left-1/2 -translate-x-1/2 z-[9990] max-w-[96vw] pointer-events-auto"
      role="navigation"
      aria-label="Navigasi Cepat Developer Mode"
    >
      <div className="flex flex-wrap items-center gap-1.5 px-3 py-2 rounded-2xl bg-[#1C1710]/95 backdrop-blur-md text-white border border-[#C59E3F]/50 shadow-2xl text-[11px]">
        <div className="flex items-center gap-1.5 pr-2 mr-1 border-r border-white/15">
          <span className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-[#C59E3F]/20 text-[#E5BD57]">
            <ShieldCheck className="w-3.5 h-3.5" />
          </span>
          <div className="leading-tight hidden sm:block">
            <span className="font-extrabold text-[#F6E2A5] block text-[11px]">DEV SUPER-ROLE</span>
            <span className="text-[9px] text-white/60 block">Akses Penuh Semua Fitur</span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => navigate("/dashboard/developer")}
          className={`px-2.5 py-1.5 rounded-xl font-semibold flex items-center gap-1 transition-all cursor-pointer ${
            pathname.startsWith("/dashboard/developer")
              ? "bg-[#C59E3F] text-[#1C1710]"
              : "bg-white/10 text-white hover:bg-white/20"
          }`}
        >
          <Terminal className="w-3 h-3" />
          <span>Dev Center</span>
        </button>

        {portals.map((portal) => {
          const basePath = `/dashboard/${portal.role}`;
          const active = pathname === basePath || pathname.startsWith(`${basePath}/`);
          return (
            <button
              key={portal.role}
              type="button"
              onClick={() => navigate(portal.defaultHref)}
              className={`px-2.5 py-1.5 rounded-xl font-semibold transition-all cursor-pointer ${
                active
                  ? "bg-[#C59E3F] text-[#1C1710]"
                  : "bg-white/10 text-white/90 hover:bg-white/20"
              }`}
            >
              {portalLabelMap[portal.role] || portal.label}
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => navigate("/docs-api")}
          className={`px-2.5 py-1.5 rounded-xl font-semibold flex items-center gap-1 transition-all cursor-pointer ${
            pathname === "/docs-api"
              ? "bg-[#C59E3F] text-[#1C1710]"
              : "bg-white/10 text-white/90 hover:bg-white/20"
          }`}
        >
          <FileCode2 className="w-3 h-3" />
          <span>API Docs</span>
        </button>

        <button
          type="button"
          onClick={() => navigate("/imam-ariadi")}
          className={`px-2.5 py-1.5 rounded-xl font-semibold flex items-center gap-1 transition-all cursor-pointer ${
            pathname === "/imam-ariadi"
              ? "bg-[#C59E3F] text-[#1C1710]"
              : "bg-white/10 text-[#F6E2A5] hover:bg-white/20"
          }`}
        >
          <Code2 className="w-3 h-3" />
          <span>/imam-ariadi</span>
          <ExternalLink className="w-2.5 h-2.5 opacity-75" />
        </button>

        <button
          type="button"
          onClick={() => navigate("/")}
          className={`px-2.5 py-1.5 rounded-xl font-semibold flex items-center gap-1 transition-all cursor-pointer ${
            pathname === "/"
              ? "bg-[#C59E3F] text-[#1C1710]"
              : "bg-white/10 text-white/90 hover:bg-white/20"
          }`}
          title="Beranda Publik"
        >
          <Globe className="w-3 h-3" />
          <span className="hidden md:inline">Web Publik</span>
        </button>

        <button
          type="button"
          onClick={() => setCollapsed(true)}
          className="ml-1 p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white/75 cursor-pointer"
          title="Kecilkan Bar Developer"
          aria-label="Kecilkan Bar Developer"
        >
          <ChevronDown className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
