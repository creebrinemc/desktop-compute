import { Database } from "bun:sqlite";
import { drizzle } from "drizzle-orm/bun-sqlite";
import { config } from "../config";

const sqlite = new Database(config.DATABASE_PATH);

sqlite.exec("PRAGMA journal_mode = WAL;");
sqlite.exec("PRAGMA foreign_keys = ON;");

export const db = drizzle(sqlite);

export function checkDatabase(): boolean {
  sqlite.query("SELECT 1").get();
  return true;
}
