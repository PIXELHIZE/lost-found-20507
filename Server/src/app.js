import express from "express";
import cookieParser from "cookie-parser";
import bcrypt from "bcryptjs";
import { createHash, randomBytes } from "node:crypto";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { config } from "./config.js";
import { query } from "./db.js";

const COOKIE = "lostfound_session";
const SESSION_SECONDS = 60 * 60 * 24 * 7;
const POST_TYPES = new Set(["LOST", "FOUND"]);
const STATUSES = new Set(["OPEN", "RESOLVED"]);
const cookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: config.secureCookies,
  path: "/",
};
const userColumns = `id, email, nickname, phone_number AS phoneNumber,
  entry_year AS entryYear, student_id AS studentId, created_at AS createdAt`;
const postColumns = `p.id, p.title, p.post_type AS postType, p.location,
  DATE_FORMAT(p.occurred_on, '%Y-%m-%d') AS occurredOn, p.status, p.description,
  p.author_id AS authorId, u.nickname AS authorNickname,
  p.created_at AS createdAt, p.updated_at AS updatedAt`;
const allowedOrigins = new Set(
  [config.port, config.clientPort].flatMap((port) => [
    `http://localhost:${port}`,
    `http://127.0.0.1:${port}`,
  ]),
);

class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
function requiredUser(req) {
  if (!req.user) throw new ApiError(401, "로그인한 뒤 이용해 주세요.");
  return req.user;
}
function text(value, name, min, max) {
  if (typeof value !== "string")
    throw new ApiError(400, `${name}을(를) 입력해 주세요.`);
  const result = value.trim();
  if ([...result].length < min || [...result].length > max)
    throw new ApiError(400, `${name}은(는) ${min}~${max}자로 입력해 주세요.`);
  return result;
}
function password(value) {
  if (
    typeof value !== "string" ||
    Buffer.byteLength(value, "utf8") < 8 ||
    Buffer.byteLength(value, "utf8") > 72
  ) {
    throw new ApiError(400, "비밀번호는 8~72바이트로 입력해 주세요.");
  }
  return value;
}
function email(value) {
  if (typeof value !== "string")
    throw new ApiError(400, "이메일을 입력해 주세요.");
  const result = value.trim().toLowerCase();
  if (result.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(result))
    throw new ApiError(400, "올바른 이메일을 입력해 주세요.");
  return result;
}
function profileBody(body, existing = null) {
  const nickname = text(body.nickname ?? existing?.nickname, "닉네임", 1, 40);
  const phoneNumber = text(
    body.phoneNumber ?? existing?.phoneNumber ?? "",
    "연락처",
    0,
    20,
  );
  if (!/^[0-9 ()+\-]*$/.test(phoneNumber))
    throw new ApiError(400, "연락처는 숫자, 공백, 괄호, +, -만 입력해 주세요.");
  const entryYear = body.entryYear ?? existing?.entryYear;
  if (!Number.isInteger(entryYear) || entryYear < 1950 || entryYear > 2100)
    throw new ApiError(
      400,
      "입학 연도는 1950~2100 사이의 정수로 입력해 주세요.",
    );
  const studentId = body.studentId ?? existing?.studentId;
  if (typeof studentId !== "string" || !/^\d{5}$/.test(studentId))
    throw new ApiError(400, "학번은 숫자 5자리로 입력해 주세요.");
  return { nickname, phoneNumber, entryYear, studentId };
}
function postId(value) {
  const id = Number(value);
  if (
    !/^\d+$/.test(String(value)) ||
    !Number.isSafeInteger(id) ||
    id < 1 ||
    id > 4294967295
  )
    throw new ApiError(400, "올바른 게시글 번호를 입력해 주세요.");
  return id;
}
function occurredOn(value) {
  if (
    typeof value !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
    value < "1000-01-01"
  )
    throw new ApiError(400, "분실·습득 날짜를 올바르게 입력해 주세요.");
  const parsed = new Date(`${value}T00:00:00.000Z`);
  if (
    Number.isNaN(parsed.getTime()) ||
    parsed.toISOString().slice(0, 10) !== value
  )
    throw new ApiError(400, "실제 존재하는 날짜를 입력해 주세요.");
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  if (value > today)
    throw new ApiError(400, "분실·습득 날짜는 오늘 이전으로 입력해 주세요.");
  return value;
}
function postBody(body, existing = null) {
  const title = text(body.title ?? existing?.title, "제목", 1, 100);
  const description = text(
    body.description ?? existing?.description,
    "상세 내용",
    1,
    10000,
  );
  const location = text(body.location ?? existing?.location, "장소", 1, 100);
  const postType = body.postType ?? existing?.postType;
  const status = body.status ?? existing?.status ?? "OPEN";
  if (!POST_TYPES.has(postType))
    throw new ApiError(400, "분실 또는 습득 유형을 선택해 주세요.");
  if (!STATUSES.has(status))
    throw new ApiError(400, "진행 중 또는 해결 완료 상태를 선택해 주세요.");
  return {
    title,
    description,
    location,
    postType,
    status,
    occurredOn: occurredOn(body.occurredOn ?? existing?.occurredOn),
  };
}
function tokenHash(token) {
  return createHash("sha256").update(token).digest("hex");
}
async function startSession(res, userId) {
  const token = randomBytes(32).toString("hex");
  await query("DELETE FROM sessions WHERE expires_at <= UTC_TIMESTAMP()");
  await query(
    "INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, DATE_ADD(UTC_TIMESTAMP(), INTERVAL ? SECOND))",
    [tokenHash(token), userId, SESSION_SECONDS],
  );
  res.cookie(COOKIE, token, {
    ...cookieOptions,
    maxAge: SESSION_SECONDS * 1000,
  });
}
async function getPost(id) {
  const [post] = await query(
    `SELECT ${postColumns} FROM lost_found_posts p INNER JOIN users u ON u.id = p.author_id WHERE p.id = ?`,
    [id],
  );
  if (!post) throw new ApiError(404, "게시글을 찾을 수 없습니다.");
  return post;
}

export function createApp() {
  const app = express();
  app.disable("x-powered-by");
  app.use((_req, res, next) => {
    res.set("X-Content-Type-Options", "nosniff");
    res.set("Referrer-Policy", "same-origin");
    next();
  });
  app.use("/api", express.json({ limit: "64kb" }));
  app.use("/api", cookieParser());
  app.use("/api", (req, res, next) => {
    res.set("Cache-Control", "no-store");
    if (!["GET", "HEAD", "OPTIONS"].includes(req.method)) {
      const origin = req.get("origin");
      if (
        (origin && !allowedOrigins.has(origin)) ||
        req.get("sec-fetch-site") === "cross-site"
      ) {
        return next(new ApiError(403, "허용되지 않은 사이트의 요청입니다."));
      }
      if (req.body !== undefined && !req.is("application/json"))
        return next(new ApiError(415, "JSON 형식으로 요청해 주세요."));
    }
    if (
      req.body !== undefined &&
      (req.body === null ||
        Array.isArray(req.body) ||
        typeof req.body !== "object")
    ) {
      return next(new ApiError(400, "입력 형식을 확인해 주세요."));
    }
    req.body ??= {};
    next();
  });
  app.use("/api", async (req, _res, next) => {
    req.user = null;
    req.sessionHash = null;
    const token = req.cookies[COOKIE];
    if (typeof token === "string" && /^[a-f0-9]{64}$/.test(token)) {
      const hash = tokenHash(token);
      const [user] = await query(
        `SELECT u.id, u.email, u.nickname, u.phone_number AS phoneNumber,
        u.entry_year AS entryYear, u.student_id AS studentId, u.created_at AS createdAt
        FROM sessions s INNER JOIN users u ON u.id = s.user_id
        WHERE s.token_hash = ? AND s.expires_at > UTC_TIMESTAMP()`,
        [hash],
      );
      if (user) {
        req.user = user;
        req.sessionHash = hash;
      }
    }
    next();
  });

  app.get("/api/health", async (_req, res) => {
    await query("SELECT 1");
    res.json({ ok: true, database: config.database });
  });
  app.get("/api/auth/me", (req, res) => res.json({ user: req.user }));
  app.post("/api/auth/register", async (req, res) => {
    const accountEmail = email(req.body.email);
    const accountPassword = password(req.body.password);
    const profile = profileBody(req.body);
    const hash = await bcrypt.hash(accountPassword, 12);
    let result;
    try {
      result = await query(
        "INSERT INTO users (email, password, nickname, phone_number, entry_year, student_id) VALUES (?, ?, ?, ?, ?, ?)",
        [
          accountEmail,
          hash,
          profile.nickname,
          profile.phoneNumber,
          profile.entryYear,
          profile.studentId,
        ],
      );
    } catch (error) {
      if (error.code === "ER_DUP_ENTRY")
        throw new ApiError(409, "이미 사용 중인 이메일입니다.");
      throw error;
    }
    const [user] = await query(
      `SELECT ${userColumns} FROM users WHERE id = ?`,
      [result.insertId],
    );
    if (req.sessionHash)
      await query("DELETE FROM sessions WHERE token_hash = ?", [
        req.sessionHash,
      ]);
    await startSession(res, user.id);
    res.status(201).json({ user });
  });
  app.post("/api/auth/login", async (req, res) => {
    const accountEmail = email(req.body.email);
    const value = password(req.body.password);
    const [account] = await query(
      `SELECT ${userColumns}, password FROM users WHERE email = ?`,
      [accountEmail],
    );
    // A fixed valid bcrypt hash keeps unknown emails on the password-check path.
    const valid = await bcrypt.compare(
      value,
      account?.password ||
        "$2b$12$X/.Ryey1CTT8M1R0cb8XxOE0kW9L/3WRwKr3zrSIlFX6tYHvvGsOS",
    );
    if (!account || !valid)
      throw new ApiError(401, "이메일 또는 비밀번호가 올바르지 않습니다.");
    delete account.password;
    if (req.sessionHash)
      await query("DELETE FROM sessions WHERE token_hash = ?", [
        req.sessionHash,
      ]);
    await startSession(res, account.id);
    res.json({ user: account });
  });
  app.post("/api/auth/logout", async (req, res) => {
    if (req.sessionHash)
      await query("DELETE FROM sessions WHERE token_hash = ?", [
        req.sessionHash,
      ]);
    res.clearCookie(COOKIE, cookieOptions).json({ ok: true });
  });
  app.patch("/api/users/me", async (req, res) => {
    const user = requiredUser(req);
    const profile = profileBody(req.body, user);
    let nextHash = null;
    if (req.body.password !== undefined) {
      const nextPassword = password(req.body.password);
      const currentPassword = password(req.body.currentPassword);
      const [account] = await query("SELECT password FROM users WHERE id = ?", [
        user.id,
      ]);
      if (
        !account ||
        !(await bcrypt.compare(currentPassword, account.password))
      )
        throw new ApiError(400, "현재 비밀번호가 올바르지 않습니다.");
      nextHash = await bcrypt.hash(nextPassword, 12);
    }
    const params = [
      profile.nickname,
      profile.phoneNumber,
      profile.entryYear,
      profile.studentId,
    ];
    if (nextHash) {
      await query(
        "UPDATE users SET nickname = ?, phone_number = ?, entry_year = ?, student_id = ?, password = ? WHERE id = ?",
        [...params, nextHash, user.id],
      );
      await query(
        "DELETE FROM sessions WHERE user_id = ? AND token_hash <> ?",
        [user.id, req.sessionHash],
      );
    } else {
      await query(
        "UPDATE users SET nickname = ?, phone_number = ?, entry_year = ?, student_id = ? WHERE id = ?",
        [...params, user.id],
      );
    }
    const [updated] = await query(
      `SELECT ${userColumns} FROM users WHERE id = ?`,
      [user.id],
    );
    res.json({ user: updated });
  });
  app.delete("/api/users/me", async (req, res) => {
    const user = requiredUser(req);
    const value = password(req.body.password);
    const [account] = await query("SELECT password FROM users WHERE id = ?", [
      user.id,
    ]);
    if (!account || !(await bcrypt.compare(value, account.password)))
      throw new ApiError(400, "비밀번호가 올바르지 않습니다.");
    await query("DELETE FROM users WHERE id = ?", [user.id]);
    res.clearCookie(COOKIE, cookieOptions).json({ ok: true });
  });

  app.get("/api/posts", async (req, res) => {
    const clauses = [];
    const params = [];
    if (req.query.mine === "1") {
      clauses.push("p.author_id = ?");
      params.push(requiredUser(req).id);
    }
    if (req.query.postType !== undefined) {
      if (!POST_TYPES.has(req.query.postType))
        throw new ApiError(400, "분실·습득 필터를 확인해 주세요.");
      clauses.push("p.post_type = ?");
      params.push(req.query.postType);
    }
    if (req.query.status !== undefined) {
      if (!STATUSES.has(req.query.status))
        throw new ApiError(400, "진행 상태 필터를 확인해 주세요.");
      clauses.push("p.status = ?");
      params.push(req.query.status);
    }
    if (req.query.q !== undefined) {
      if (typeof req.query.q !== "string" || req.query.q.length > 100)
        throw new ApiError(400, "검색어는 100자 이내로 입력해 주세요.");
      const term = req.query.q.trim();
      if (term) {
        // LOCATE treats % and _ as literal characters rather than SQL wildcards.
        clauses.push(
          "(LOCATE(?, p.title) > 0 OR LOCATE(?, p.description) > 0 OR LOCATE(?, p.location) > 0)",
        );
        params.push(term, term, term);
      }
    }
    const posts = await query(
      `SELECT ${postColumns} FROM lost_found_posts p INNER JOIN users u ON u.id = p.author_id
      ${clauses.length ? `WHERE ${clauses.join(" AND ")}` : ""} ORDER BY p.created_at DESC, p.id DESC`,
      params,
    );
    res.json({ posts, total: posts.length });
  });
  app.get("/api/posts/:id", async (req, res) => {
    res.json({ post: await getPost(postId(req.params.id)) });
  });
  app.post("/api/posts", async (req, res) => {
    const user = requiredUser(req);
    const post = postBody(req.body);
    const result = await query(
      "INSERT INTO lost_found_posts (title, post_type, location, occurred_on, description, author_id, status) VALUES (?, ?, ?, ?, ?, ?, ?)",
      [
        post.title,
        post.postType,
        post.location,
        post.occurredOn,
        post.description,
        user.id,
        post.status,
      ],
    );
    res.status(201).json({ post: await getPost(result.insertId) });
  });
  app.patch("/api/posts/:id", async (req, res) => {
    const user = requiredUser(req);
    const id = postId(req.params.id);
    const existing = await getPost(id);
    if (existing.authorId !== user.id)
      throw new ApiError(403, "내가 작성한 게시글만 수정할 수 있습니다.");
    const post = postBody(req.body, existing);
    await query(
      "UPDATE lost_found_posts SET title = ?, post_type = ?, location = ?, occurred_on = ?, description = ?, status = ? WHERE id = ? AND author_id = ?",
      [
        post.title,
        post.postType,
        post.location,
        post.occurredOn,
        post.description,
        post.status,
        id,
        user.id,
      ],
    );
    res.json({ post: await getPost(id) });
  });
  app.delete("/api/posts/:id", async (req, res) => {
    const user = requiredUser(req);
    const id = postId(req.params.id);
    const existing = await getPost(id);
    if (existing.authorId !== user.id)
      throw new ApiError(403, "내가 작성한 게시글만 삭제할 수 있습니다.");
    await query("DELETE FROM lost_found_posts WHERE id = ? AND author_id = ?", [
      id,
      user.id,
    ]);
    res.json({ ok: true });
  });
  app.get("/api/reports/post-authors", async (_req, res) => {
    const rows =
      await query(`SELECT p.id AS postId, p.title, p.post_type AS postType,
      p.location, p.status, u.id AS authorId, u.nickname, p.updated_at AS updatedAt
      FROM lost_found_posts p INNER JOIN users u ON p.author_id = u.id ORDER BY p.updated_at DESC, p.id DESC`);
    res.json({ rows });
  });
  app.get("/api/reports/author-stats", async (_req, res) => {
    const rows =
      await query(`SELECT u.id AS userId, u.nickname, COUNT(p.id) AS postCount,
      COALESCE(SUM(p.status = 'OPEN'), 0) AS openCount,
      COALESCE(SUM(p.status = 'RESOLVED'), 0) AS resolvedCount,
      MAX(p.updated_at) AS lastUpdatedAt
      FROM users u LEFT JOIN lost_found_posts p ON p.author_id = u.id
      GROUP BY u.id, u.nickname ORDER BY postCount DESC, u.id ASC`);
    res.json({
      rows: rows.map((row) => ({
        ...row,
        postCount: Number(row.postCount),
        openCount: Number(row.openCount),
        resolvedCount: Number(row.resolvedCount),
      })),
    });
  });
  app.use("/api", (_req, _res, next) =>
    next(new ApiError(404, "요청한 API를 찾을 수 없습니다.")),
  );

  const clientDist = fileURLToPath(
    new URL("../../Client/dist/", import.meta.url),
  );
  if (existsSync(new URL("../../Client/dist/index.html", import.meta.url))) {
    app.use(express.static(clientDist));
    app.get("/{*path}", (_req, res) => res.sendFile(`${clientDist}index.html`));
  } else {
    app.get("/", (_req, res) =>
      res
        .type("text/plain")
        .send(
          "분실물 게시판 API가 실행 중입니다. 개발 화면: http://localhost:5179 / 배포 화면: npm run build 후 서버를 다시 실행하세요.",
        ),
    );
  }
  app.use((error, _req, res, _next) => {
    if (error.type === "entity.too.large")
      return res.status(413).json({ error: "입력 내용이 너무 큽니다." });
    if (error instanceof SyntaxError && error.status === 400)
      return res.status(400).json({ error: "JSON 입력 형식을 확인해 주세요." });
    if (error instanceof ApiError)
      return res.status(error.status).json({ error: error.message });
    console.error(
      "Lost & Found request failed:",
      error.code || error.name || "unknown",
    );
    res
      .status(500)
      .json({
        error: "요청을 처리하지 못했습니다. 서버와 MySQL 연결을 확인해 주세요.",
      });
  });
  return app;
}
