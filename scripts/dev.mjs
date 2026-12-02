import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = new URL("../", import.meta.url);
// Launch Node directly so Windows does not need shell command quoting or npm.cmd.
const children = [
  spawn(process.execPath, ["--watch", "src/index.js"], {
    cwd: fileURLToPath(new URL("Server/", root)),
    stdio: "inherit",
  }),
  spawn(
    process.execPath,
    [fileURLToPath(new URL("node_modules/vite/bin/vite.js", root))],
    { cwd: fileURLToPath(new URL("Client/", root)), stdio: "inherit" },
  ),
];
let stopping = false;
function stop(code = 0) {
  if (stopping) return;
  stopping = true;
  for (const child of children) child.kill();
  process.exitCode = code;
}
for (const child of children) {
  child.on("error", (error) => {
    console.error(error.message);
    stop(1);
  });
  child.on("exit", (code) => stop(code ?? 0));
}
process.on("SIGINT", () => stop());
process.on("SIGTERM", () => stop());
