"use server";

import { revalidatePath } from "next/cache";
import { membersServerSchema } from "./server.schema";
import { MEMBERS_INTENT } from "./contants";
import { COOKIES_KEYS } from "@robin/constants";
import { retrieveTokenFromCookie } from "@/server-utils/utils";
import apiClient from "@/lib/axios";

export type MemberActionState = {
  success?: string;
  error?: string;
};

export async function memberAction(
  { slug }: { slug: string },
  _prev: MemberActionState,
  formData: FormData,
): Promise<MemberActionState> {
  const raw = Object.fromEntries(formData);
  const parsed = membersServerSchema.safeParse(raw);

  if (!parsed.success) {
    return {
      error: parsed.error.flatten().formErrors[0] ?? "Invalid Input",
    };
  }

  const token = await retrieveTokenFromCookie();
  const { intent, ...data } = parsed.data;

  try {
    switch (intent) {
      case MEMBERS_INTENT.INVITE: {
        await apiClient.post(
          `/orgs/${slug}/members/invite`,
          { email: (data as { email: string }).email },
          {
            headers: {
              Cookie: `${COOKIES_KEYS.ACCESS_TOKEN}=${token}`,
            },
          },
        );

        revalidatePath(`/organizations/${slug}/settings/members`);
        return { success: "Invite sent." };
      }

      case MEMBERS_INTENT.UPDATE_ROLE: {
        const { memberId, role } = data as {
          memberId: string;
          role: string;
        };

        await apiClient.patch(
          `/orgs/${slug}/members/${memberId}/role`,
          { role },
          {
            headers: {
              Cookie: `${COOKIES_KEYS.ACCESS_TOKEN}=${token}`,
            },
          },
        );

        revalidatePath(`/organizations/${slug}/settings/members`);
        return { success: "Role Updated" };
      }

      case MEMBERS_INTENT.REMOVE: {
        const { memberId } = data as { memberId: string };

        await apiClient.delete(`/orgs/${slug}/members/${memberId}`, {
          headers: {
            Cookie: `${COOKIES_KEYS.ACCESS_TOKEN}=${token}`,
          },
        });

        revalidatePath(`/organizations/${slug}/settings/members`);
        return { success: "Member Removed" };
      }

      default:
        return { error: "Invalid action intent." };
    }
  } catch (err: any) {
    console.error("Member action failed:", err);

    return {
      error: { error: err.response?.data?.message ?? "Something went wrong" },
    };
  }
}
