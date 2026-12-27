import { attachDatabasePool } from "@vercel/functions";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as authSchema from "./auth-schema";
import * as schema from "./schema";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is missing. Add it to your .env file.");
}

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  // Without these limits, a page waits forever when a connection dies silently
  connectionTimeoutMillis: 10_000,
  query_timeout: 5_000,
  idleTimeoutMillis: 5_000,
});

// An unused connection broke. The pool opens a new one by itself
pool.on("error", (error) => console.error("Database connection lost:", error.message));

// On Vercel, close unused connections before the server goes to sleep
attachDatabasePool(pool);

export const db = drizzle(pool, { schema: { ...schema, ...authSchema } });