import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { COOKIES_KEYS } from "@robin/constants";

export async function retrieveTokenFromCookie(): Promise<string> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIES_KEYS.ACCESS_TOKEN)?.value;
  if (!token) {
    redirect("/login");
  }
  return token;
}
