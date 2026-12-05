import { COOKIES_KEYS } from "@robin/constants";
import { cookies } from "next/headers";
import type { NextResponse } from "next/server";

type ParsedCookies = {
  name: string;
  value: string;
  options: {
    path: string;
    maxAge?: number;
    httpOnly: boolean;
    secure: boolean;
    sameSite: "lax" | "strict" | "none";
  };
};

export function parseSetCookies(setCookie: string): ParsedCookies {
  const parts = setCookie.split(";").map((part) => part.trim());
  const [nameValue, ...attributes] = parts;

  const seperatorIndex = nameValue.indexOf("=");
  const name = nameValue.slice(0, seperatorIndex);
  const value = nameValue.slice(seperatorIndex + 1);

  const options: ParsedCookies["options"] = {
    path: "/",
    httpOnly: false,
    secure: false,
    sameSite: "lax",
  };

  for (const attribute of attributes) {
    const seperator = attribute.indexOf("=");
    const key = (
      seperator === -1 ? attribute : attribute.slice(0, seperator)
    ).toLocaleLowerCase();
    const val = seperator === -1 ? "" : attribute.slice(seperator + 1);
    switch (key) {
      case "path":
        options.path = val;
        break;
      case "max-age":
        options.maxAge = Number.parseInt(val, 10);
        break;
      case "httponly":
        options.httpOnly = true;
        break;
      case "secure":
        options.secure = true;
        break;
      case "samesite":
        options.sameSite =
          val.toLocaleLowerCase() as ParsedCookies["options"]["sameSite"];
        break;
    }
  }
  return { name, value, options };
}

function isAuthCookie(name: string) {
  return (
    name === COOKIES_KEYS.ACCESS_TOKEN || name === COOKIES_KEYS.REFRESH_TOKEN
  );
}

export async function applyAuthCookiesFromResponse(response: Response) {
  const cookieStore = await cookies();
  for (const header of response.headers.getSetCookie()) {
    const parsed = parseSetCookies(header);
    if (!isAuthCookie(parsed.name)) continue;
    cookieStore.set(parsed.name, parsed.value, parsed.options);
  }
}

export async function applyAuthCookiesToResponse(response: NextResponse, setCookieHeaders: string[]) {
  for (const header of setCookieHeaders) {
    const parsed = parseSetCookies(header);
    if (!isAuthCookie(parsed.name)) continue;
    response.cookies.set(parsed.name, parsed.value, parsed.options);
  }
}
