import { app } from "../src/app.js";
import supertest from "supertest";

export const request = supertest(app);

export interface AuthTokens {
  token: string;
  refreshToken: string;
  userId: number;
  role: string;
}

let cachedTokens: Record<string, AuthTokens> = {};

/** Login as a seeded user and return tokens. Caches per email for reuse. */
export async function loginAs(email: string): Promise<AuthTokens> {
  if (cachedTokens[email]) return cachedTokens[email]!;

  const res = await request
    .post("/api/auth/login")
    .send({ email, password: "password123" })
    .expect(200);

  const data = res.body.data;
  const tokens: AuthTokens = {
    token: data.token,
    refreshToken: data.refreshToken,
    userId: data.user.id,
    role: data.user.role,
  };
  cachedTokens[email] = tokens;
  return tokens;
}

/** Wipe the token cache so next loginAs hits the server. */
export function clearTokenCache(): void {
  cachedTokens = {};
}
