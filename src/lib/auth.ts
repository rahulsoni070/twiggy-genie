import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { bearer } from "better-auth/plugins";
import { db } from "../db";

export const auth = betterAuth({
  database: drizzleAdapter(db, { provider: "pg" }),
  emailAndPassword: { enabled: true },
  trustedOrigins: (request) => {
    const host = request?.headers.get("host");
    return host ? [`https://${host}`, `http://${host}`] : [];
  },
  plugins: [bearer()],
});