import { apiClient } from "@/core/api/apiClient";

export interface DeveloperHighlightItem {
  label: string;
  value: string;
}

export interface DeveloperProfileData {
  id?: number;
  slug: string;
  full_name: string;
  role_title: string;
  headline: string;
  story: string;
  bio: string | null;
  avatar_url: string | null;
  email: string | null;
  phone: string | null;
  whatsapp: string | null;
  location: string | null;
  website_url: string | null;
  github_url: string | null;
  linkedin_url: string | null;
  instagram_url: string | null;
  tech_stack: string[];
  highlights: DeveloperHighlightItem[];
  is_active: boolean;
}

export interface DeveloperPortfolioItemData {
  id?: number;
  developer_profile_id?: number;
  category: string;
  title: string;
  subtitle: string | null;
  period: string | null;
  description: string | null;
  tags: string[];
  link_url: string | null;
  sort_order: number;
  is_published: boolean;
}

export interface DeveloperProfileResponse {
  profile: DeveloperProfileData;
  items: DeveloperPortfolioItemData[];
  source?: string;
}

export interface DeveloperSystemRouteEndpoint {
  methods: string[];
  uri: string;
  middleware: string[];
}

export interface DeveloperSystemRouteGroup {
  module: string;
  count: number;
  endpoints: DeveloperSystemRouteEndpoint[];
}

export interface DeveloperSystemOverview {
  total_routes: number;
  total_modules: number;
  route_groups: DeveloperSystemRouteGroup[];
  total_users: number;
  user_counts_by_role: Record<string, number>;
  environment: {
    php_version: string;
    laravel_version: string;
    app_env: string;
    app_url: string;
  };
}

export const developerProfileApi = {
  getPublicProfile: async (slug = "imam-ariadi"): Promise<DeveloperProfileResponse> => {
    const cleanSlug = encodeURIComponent(slug || "imam-ariadi");
    return apiClient.get(`/public/developer-profile/${cleanSlug}`, { skipToast: true });
  },

  getProfileForEdit: async (): Promise<DeveloperProfileResponse> => {
    return apiClient.get("/developer/profile", { skipToast: true });
  },

  updateProfile: async (
    payload: Partial<DeveloperProfileData> & { avatar_base64?: string | null }
  ): Promise<DeveloperProfileResponse & { message: string }> => {
    return apiClient.put("/developer/profile", payload);
  },

  createItem: async (
    payload: Omit<DeveloperPortfolioItemData, "id" | "developer_profile_id">
  ): Promise<{ message: string; item: DeveloperPortfolioItemData }> => {
    return apiClient.post("/developer/profile/items", payload);
  },

  updateItem: async (
    id: number,
    payload: Partial<DeveloperPortfolioItemData>
  ): Promise<{ message: string; item: DeveloperPortfolioItemData }> => {
    return apiClient.put(`/developer/profile/items/${id}`, payload);
  },

  deleteItem: async (id: number): Promise<{ message: string }> => {
    return apiClient.delete(`/developer/profile/items/${id}`);
  },

  getSystemOverview: async (): Promise<DeveloperSystemOverview> => {
    return apiClient.get("/developer/system-overview", { skipToast: true });
  },
};
