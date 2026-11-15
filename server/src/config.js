import dotenv from "dotenv";
import { fileURLToPath } from "node:url";

dotenv.config({
  path: fileURLToPath(new URL("../.env", import.meta.url)),
  quiet: true,
});

function port(value, fallback) {
  const result = Number(value ?? fallback);
  if (!Number.isInteger(result) || result < 1 || result > 65535)
    throw new Error("포트 설정을 확인해 주세요.");
  return result;
}

export const config = {
  port: port(process.env.PORT, 3001),
  clientPort: port(process.env.CLIENT_PORT, 5179),
  database: process.env.DB_NAME || "lost_found_20507",
  db: {
    host: process.env.DB_HOST || "127.0.0.1",
    port: port(process.env.DB_PORT, 3306),
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
  },
  secureCookies: process.env.COOKIE_SECURE === "true",
};

// Only identifiers from local configuration are interpolated into CREATE DATABASE.
if (!/^[A-Za-z][A-Za-z0-9_]*_20507$/.test(config.database)) {
  throw new Error("DB_NAME은 영문으로 시작하고 _20507로 끝나야 합니다.");
}
