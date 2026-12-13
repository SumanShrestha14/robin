"use server";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { COOKIES_KEYS } from "@robin/constants";
export async function signOut() {
  await fetch(`${process.env.API_URL}/auth/logout`, {
    method: "POST",
  });

  const cookieStore = await cookies();
  cookieStore.delete(COOKIES_KEYS.ACCESS_TOKEN);
  cookieStore.delete(COOKIES_KEYS.REFRESH_TOKEN);
  redirect("/login");
}
