import { z } from 'zod';
import type { LoginInput, RegisterInput } from "@robin/types";
export const loginSchema = z.object({
  email: z.string().email('Invalid email'),
  password: z.string().min(1, 'Password is required')
}) satisfies z.ZodType<LoginInput>;


export const registerSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  email: z.string().email('Invalid email'),
  password: z.string().min(8, 'Password must be 8 character long')
}) satisfies z.ZodType<RegisterInput>;
