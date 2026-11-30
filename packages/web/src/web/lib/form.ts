import type { FieldErrors, FieldValues, Resolver, ResolverResult } from "react-hook-form";
import type { z } from "zod";

/** Résolveur react-hook-form basé directement sur un schéma zod (sans @hookform/resolvers). */
export function zodResolve<T extends FieldValues>(schema: z.ZodType<T, any>): Resolver<T> {
  return async (values): Promise<ResolverResult<T>> => {
    const result = schema.safeParse(values);
    if (result.success) return { values: result.data as T, errors: {} } as ResolverResult<T>;
    const errors: Record<string, { type: string; message: string }> = {};
    for (const issue of result.error.issues) {
      const key = issue.path.join(".");
      if (key && !errors[key]) errors[key] = { type: issue.code, message: issue.message };
    }
    return { values: {} as T, errors: errors as FieldErrors<T> } as ResolverResult<T>;
  };
}

export const PHONE_RE = /^[+0-9 ()./-]{8,20}$/;
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
