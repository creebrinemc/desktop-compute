import { defineConfig } from "drizzle-kit";

export default defineConfig({
  dialect: "sqlite",
  schema: "./src/database/schema.ts",
  out: "./drizzle",
  dbCredentials: {
    url: "./data/desktop-compute.sqlite",
  },
  strict: true,
  verbose: true,
});
