import { migrate } from "drizzle-orm/bun-sqlite/migrator";
import { db } from "./client";

console.log("Applying database migrations...");

migrate(db, {
  migrationsFolder: "./drizzle",
});

console.log("Database migrations applied successfully.");
