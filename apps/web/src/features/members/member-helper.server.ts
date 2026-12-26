import apiClient from "@/lib/axios";
import { retrieveTokenFromCookie } from "@/server-utils/utils";
import { COOKIES_KEYS } from "@robin/constants";
import { redirect } from "next/navigation";
import type { OrgMemberWithUser } from "@robin/types";

export async function retrieveMembersFromApi(
  slug: string,
): Promise<OrgMemberWithUser[]> {
  const token = await retrieveTokenFromCookie();
  try {
    const { data } = await apiClient.get(`orgs/${slug}/members`, {
      headers: {
        Cookie: `${COOKIES_KEYS.ACCESS_TOKEN}=${token}`,
      },
    });
    return data;
  } catch {
    redirect("/organizations");
  }
}
