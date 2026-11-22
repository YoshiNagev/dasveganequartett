import type { User } from "@supabase/supabase-js";
import { supabaseAdmin } from "./supabaseAdmin";

export class AccessAuthError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "AccessAuthError";
    this.status = status;
  }
}

function bearerToken(request: Request): string | null {
  const authorization = request.headers.get("authorization");
  if (!authorization?.startsWith("Bearer ")) return null;
  return authorization.slice("Bearer ".length).trim() || null;
}

export async function requireApiUser(request: Request): Promise<User> {
  const token = bearerToken(request);
  if (!token) {
    throw new AccessAuthError("Bitte melde dich zuerst an.", 401);
  }

  const {
    data: { user },
    error,
  } = await supabaseAdmin.auth.getUser(token);

  if (error || !user) {
    throw new AccessAuthError(
      "Deine Sitzung ist abgelaufen. Bitte melde dich erneut an.",
      401
    );
  }

  return user;
}

