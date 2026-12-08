import { redirect } from "next/navigation";
import appClient from "@/lib/axios";
import { retrieveTokenFromCookie } from "@/server-utils/utils";
import { COOKIES_KEYS } from "@robin/constants";
import type { OrganizationWithMeta } from "@robin/types";
import apiClient from "@/lib/axios";

export async function retrieveMyOrganizationFromAPI(): Promise<
  OrganizationWithMeta[]
> {
  const token = await retrieveTokenFromCookie();
  try {
    const { data } = await apiClient.get<OrganizationWithMeta[]>("/orgs", {
      headers: {
        Cookie: `${COOKIES_KEYS.ACCESS_TOKEN}=${token}`,
      },
    });
    return data;
  } catch {
    redirect("/login");
  }
}
export async function retrieveOrganizationBySlugFromAPI(slug: string) {
  const token = await retrieveTokenFromCookie();
  try {
    const { data } = await apiClient.get(`/orgs/${slug}`, {
      headers: {
        Cookie: `${COOKIES_KEYS.ACCESS_TOKEN}=${token}`,
      },
    });
    return data;
  } catch {
    redirect("/organization");
  }
}
