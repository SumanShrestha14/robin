export const AUTH_INTENT = {
  LOGIN: "login",
  REGISTER: "register",
} as const;
export type AuthIntent = (typeof AUTH_INTENT)[keyof typeof AUTH_INTENT];
