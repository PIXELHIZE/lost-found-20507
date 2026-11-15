import { mkdir, rm } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = fileURLToPath(new URL("../", import.meta.url));
const output = path.join(root, "submission");
await mkdir(output, { recursive: true });
const pending = execFileSync("git", ["status", "--porcelain"], {
  cwd: root,
  encoding: "utf8",
}).trim();
if (pending)
  throw new Error(
    "최신 소스가 압축에 포함되도록 변경 사항을 먼저 커밋해 주세요.",
  );
const archive = path.join(output, "LostFound-20507.zip");
await rm(archive, { force: true });
// Archive tracked source only: no .env, node_modules, generated data, or original coursework.
execFileSync(
  "git",
  [
    "archive",
    "--format=zip",
    "--prefix=LostFound-20507/",
    "-o",
    archive,
    "HEAD",
  ],
  { cwd: root, stdio: "inherit" },
);
console.log(archive);
