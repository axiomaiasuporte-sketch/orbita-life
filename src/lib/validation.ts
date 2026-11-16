import { z } from "zod";
import { t } from "@/i18n/pt-BR";

export const USERNAME_REGEX = /^[a-z0-9_.]{3,20}$/;

export const usernameSchema = z
  .string()
  .trim()
  .transform((v) => v.toLowerCase())
  .refine((v) => USERNAME_REGEX.test(v), t.validation.usernameFormat);

export const passwordSchema = z
  .string()
  .min(8, t.validation.passwordMin)
  .max(128)
  .regex(/[A-Z]/, t.validation.passwordUpper)
  .regex(/[a-z]/, t.validation.passwordLower)
  .regex(/[0-9]/, t.validation.passwordNumber);

export const signUpSchema = z
  .object({
    fullName: z.string().trim().min(1, t.validation.required).max(120, t.validation.nameMax),
    email: z.string().trim().toLowerCase().email(t.validation.email),
    username: usernameSchema,
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: t.validation.passwordMatch,
    path: ["confirmPassword"],
  });

export const signInSchema = z.object({
  identifier: z.string().trim().min(1, t.validation.required).max(254),
  password: z.string().min(1, t.validation.required).max(128),
});

export const newPasswordSchema = z
  .object({ password: passwordSchema, confirmPassword: z.string() })
  .refine((d) => d.password === d.confirmPassword, {
    message: t.validation.passwordMatch,
    path: ["confirmPassword"],
  });

/** An identifier with "@" is treated as e-mail; anything else as a username. */
export function isEmailIdentifier(identifier: string) {
  return identifier.includes("@");
}

/** Returns the first error message per field, for simple form display. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}

/** Same-origin relative path only; anything else falls back to the app home. */
export function safeRedirect(value: unknown, fallback = "/inicio"): string {
  if (typeof value !== "string") return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback;
  return value;
}
