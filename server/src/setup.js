import mysql from "mysql2/promise";
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { config } from "./config.js";

export async function initializeDatabase() {
  const connection = await mysql.createConnection({
    ...config.db,
    charset: "utf8mb4",
  });
  try {
    await connection.query(
      `CREATE DATABASE IF NOT EXISTS \`${config.database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
    );
    await connection.changeUser({ database: config.database });
    const schema = await readFile(
      new URL("../../database/schema.sql", import.meta.url),
      "utf8",
    );
    // schema.sql is a tracked, trusted source file; no multi-statement setting is enabled.
    const statements = schema
      .replace(/^--.*$/gm, "")
      .split(";")
      .map((s) => s.trim())
      .filter(Boolean);
    for (const statement of statements) await connection.query(statement);
    console.log(
      `MySQL ${config.database}: users, lost_found_posts, sessions 테이블 준비 완료`,
    );
  } finally {
    await connection.end();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  await initializeDatabase();
