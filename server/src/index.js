import { createApp } from "./app.js";
import { config } from "./config.js";
import { pool } from "./db.js";

try {
  await pool.query("SELECT 1 FROM users LIMIT 1");
} catch (error) {
  console.error(
    "MySQL 연결에 실패했습니다. MySQL 실행 → server/.env 확인 → npm run db:init 순서로 확인해 주세요.",
  );
  console.error(
    `DB ${config.db.host}:${config.db.port}/${config.database} (${error.code || "연결 오류"})`,
  );
  await pool.end();
  process.exit(1);
}

const server = createApp().listen(config.port, "127.0.0.1", () => {
  console.log(
    `Lost & Found: http://localhost:${config.port} (DB: ${config.database})`,
  );
});
async function shutdown() {
  server.close(async () => {
    await pool.end();
    process.exit(0);
  });
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
