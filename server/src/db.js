import mysql from "mysql2/promise";
import { config } from "./config.js";

export const pool = mysql.createPool({
  ...config.db,
  database: config.database,
  charset: "utf8mb4",
  timezone: "Z",
  waitForConnections: true,
  connectionLimit: 10,
  decimalNumbers: true,
  multipleStatements: false,
});

// Return TIMESTAMP values in UTC on school PCs regardless of their OS timezone.
pool.on("connection", (connection) => {
  connection.query("SET time_zone = '+00:00'");
});

export async function query(sql, params = []) {
  const [rows] = await pool.execute(sql, params);
  return rows;
}
