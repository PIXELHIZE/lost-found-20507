import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";

// CRUD tests always use their own database; never delete the submission database.
process.env.DB_NAME = "lost_found_test_20507";
const { initializeDatabase } = await import("../src/setup.js");
const { createApp } = await import("../src/app.js");
const { pool } = await import("../src/db.js");

test("school lost-and-found workflow against real MySQL", async (t) => {
  await initializeDatabase();
  const server = createApp().listen(0, "127.0.0.1");
  await once(server, "listening");
  const base = `http://127.0.0.1:${server.address().port}`;
  const suffix = randomUUID().replaceAll("-", "").slice(0, 12);
  const a = { cookie: "", email: `qa_a_${suffix}@example.com` };
  const b = { cookie: "", email: `qa_b_${suffix}@example.com` };
  const password = "testpass123!";
  const ids = [];
  let postId;
  const draft = {
    title: "분실물 평가 📝",
    description: "검정 필통\n' OR 1=1; DROP TABLE users; --",
    postType: "FOUND",
    location: "1층 로비",
    occurredOn: "2026-11-08",
    status: "OPEN",
  };
  async function request(method, path, body, jar, headers = {}) {
    const response = await fetch(`${base}${path}`, {
      method,
      headers: {
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
        ...(jar?.cookie ? { Cookie: jar.cookie } : {}),
        ...headers,
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    if (jar) {
      const cookie = response.headers
        .getSetCookie()
        .find((item) => item.startsWith("lostfound_session="));
      if (cookie) jar.cookie = cookie.split(";")[0];
    }
    return { status: response.status, body: await response.json() };
  }
  try {
    await t.test("health connects to the isolated test database", async () => {
      const result = await request("GET", "/api/health");
      assert.equal(result.status, 200);
      assert.equal(result.body.database, "lost_found_test_20507");
    });
    await t.test(
      "member create/read preserves submitted profile fields and bcrypt password",
      async () => {
        for (const [jar, nickname, studentId] of [
          [a, "평가 하준", "20507"],
          [b, "평가 민서", "20508"],
        ]) {
          const result = await request(
            "POST",
            "/api/auth/register",
            {
              email: jar.email,
              password,
              nickname,
              phoneNumber: "010-0000-0000",
              entryYear: 2026,
              studentId,
            },
            jar,
          );
          assert.equal(result.status, 201, JSON.stringify(result.body));
          jar.id = result.body.user.id;
          ids.push(jar.id);
          assert.ok(jar.cookie);
          assert.equal(result.body.user.password, undefined);
          assert.equal(result.body.user.passwordHash, undefined);
        }
        const me = await request("GET", "/api/auth/me", undefined, a);
        assert.equal(me.body.user.email, a.email);
        assert.equal(me.body.user.studentId, "20507");
        const [rows] = await pool.execute(
          "SELECT password FROM users WHERE id = ?",
          [a.id],
        );
        assert.match(rows[0].password, /^\$2[aby]\$/);
        assert.notEqual(rows[0].password, password);
      },
    );
    await t.test(
      "duplicate and invalid registrations and wrong password rejected",
      async () => {
        const member = {
          email: a.email,
          password,
          nickname: "중복",
          entryYear: 2026,
          studentId: "20507",
          phoneNumber: "",
        };
        assert.equal(
          (await request("POST", "/api/auth/register", member)).status,
          409,
        );
        assert.equal(
          (
            await request("POST", "/api/auth/register", {
              ...member,
              email: "invalid",
              password: "short",
            })
          ).status,
          400,
        );
        assert.equal(
          (
            await request("POST", "/api/auth/login", {
              email: a.email,
              password: "incorrect",
            })
          ).status,
          401,
        );
      },
    );
    await t.test(
      "unauthenticated writes and foreign-origin mutations rejected",
      async () => {
        assert.equal((await request("POST", "/api/posts", draft)).status, 401);
        assert.equal(
          (
            await request("POST", "/api/auth/logout", {}, a, {
              Origin: "https://untrusted.example",
            })
          ).status,
          403,
        );
      },
    );
    await t.test(
      "post create persists original fields and literal SQL-looking text",
      async () => {
        const result = await request("POST", "/api/posts", draft, a);
        assert.equal(result.status, 201, JSON.stringify(result.body));
        postId = result.body.post.id;
        assert.equal(result.body.post.authorId, a.id);
        assert.equal(result.body.post.occurredOn, "2026-11-08");
        assert.equal(result.body.post.description, draft.description);
        assert.ok(
          Math.abs(
            Date.now() - new Date(result.body.post.createdAt).getTime(),
          ) < 60_000,
        );
      },
    );
    await t.test(
      "public post detail returns one post without exposing private member fields",
      async () => {
        const result = await request("GET", `/api/posts/${postId}`);
        assert.equal(result.status, 200);
        assert.equal(result.body.post.id, postId);
        assert.equal(result.body.post.title, draft.title);
        assert.equal(result.body.post.description, draft.description);
        assert.equal(result.body.post.postType, draft.postType);
        assert.equal(result.body.post.location, draft.location);
        assert.equal(result.body.post.occurredOn, draft.occurredOn);
        assert.equal(result.body.post.status, draft.status);
        assert.equal(result.body.post.authorId, a.id);
        assert.equal(result.body.post.authorNickname, "평가 하준");
        for (const field of ["email", "phoneNumber", "studentId", "password", "passwordHash"]) {
          assert.equal(result.body.post[field], undefined);
        }
        assert.equal((await request("GET", "/api/posts/not-an-id")).status, 400);
        assert.equal((await request("GET", "/api/posts/4294967295")).status, 404);
      },
    );
    await t.test(
      "public list, owner filter, type/status filter, and location search",
      async () => {
        const all = await request("GET", "/api/posts");
        assert.ok(all.body.posts.some((post) => post.id === postId));
        const visible = all.body.posts.find((post) => post.id === postId);
        assert.equal(visible.phoneNumber, undefined);
        assert.equal(visible.email, undefined);
        assert.equal(
          (await request("GET", "/api/posts?mine=1", undefined, b)).body.posts
            .length,
          0,
        );
        const search = await request(
          "GET",
          `/api/posts?q=${encodeURIComponent("1층 로비")}&postType=FOUND&status=OPEN`,
        );
        assert.ok(search.body.posts.some((post) => post.id === postId));
        const other = await request("GET", "/api/posts?postType=LOST");
        assert.ok(!other.body.posts.some((post) => post.id === postId));
      },
    );
    await t.test("non-owner cannot update or delete the post", async () => {
      assert.equal(
        (
          await request(
            "PATCH",
            `/api/posts/${postId}`,
            { ...draft, title: "침범" },
            b,
          )
        ).status,
        403,
      );
      assert.equal(
        (await request("DELETE", `/api/posts/${postId}`, undefined, b)).status,
        403,
      );
    });
    await t.test(
      "both JOIN reports show correct ownership, open counts, and zero-post users",
      async () => {
        const details = await request("GET", "/api/reports/post-authors");
        const detail = details.body.rows.find((row) => row.postId === postId);
        assert.equal(detail.nickname, "평가 하준");
        assert.equal(detail.authorId, a.id);
        assert.equal(detail.phoneNumber, undefined);
        const stats = await request("GET", "/api/reports/author-stats");
        assert.equal(
          Number(stats.body.rows.find((row) => row.userId === a.id).postCount),
          1,
        );
        assert.equal(
          Number(stats.body.rows.find((row) => row.userId === a.id).openCount),
          1,
        );
        assert.equal(
          Number(stats.body.rows.find((row) => row.userId === b.id).postCount),
          0,
        );
      },
    );
    await t.test(
      "profile update and resolution match original submitted SQL workflow",
      async () => {
        const profile = await request(
          "PATCH",
          "/api/users/me",
          {
            nickname: "실습회원",
            phoneNumber: "010-0000-0193",
            entryYear: 2026,
            studentId: "19913",
          },
          a,
        );
        assert.equal(profile.status, 200, JSON.stringify(profile.body));
        assert.equal(profile.body.user.studentId, "19913");
        const edit = await request(
          "PATCH",
          `/api/posts/${postId}`,
          { ...draft, location: "1층 안내실", status: "RESOLVED" },
          a,
        );
        assert.equal(edit.status, 200, JSON.stringify(edit.body));
        assert.equal(edit.body.post.status, "RESOLVED");
        const report = await request("GET", "/api/reports/post-authors");
        assert.equal(
          report.body.rows.find((row) => row.postId === postId).nickname,
          "실습회원",
        );
        const stats = await request("GET", "/api/reports/author-stats");
        assert.equal(
          Number(
            stats.body.rows.find((row) => row.userId === a.id).resolvedCount,
          ),
          1,
        );
      },
    );
    await t.test(
      "new application instance reads persisted MySQL posts",
      async () => {
        const restarted = createApp().listen(0, "127.0.0.1");
        await once(restarted, "listening");
        try {
          const response = await fetch(
            `http://127.0.0.1:${restarted.address().port}/api/posts`,
          );
          const data = await response.json();
          assert.equal(
            data.posts.find((post) => post.id === postId).location,
            "1층 안내실",
          );
        } finally {
          await new Promise((resolve) => restarted.close(resolve));
        }
      },
    );
    await t.test(
      "password change verifies current password, logout, and renewed login",
      async () => {
        const fields = {
          nickname: "실습회원",
          phoneNumber: "",
          entryYear: 2026,
          studentId: "19913",
          password: "newpass123!",
        };
        assert.equal(
          (
            await request(
              "PATCH",
              "/api/users/me",
              { ...fields, currentPassword: "wrongpass123!" },
              a,
            )
          ).status,
          400,
        );
        assert.equal(
          (
            await request(
              "PATCH",
              "/api/users/me",
              { ...fields, currentPassword: password },
              a,
            )
          ).status,
          200,
        );
        assert.equal(
          (await request("POST", "/api/auth/logout", {}, a)).status,
          200,
        );
        assert.equal(
          (await request("GET", "/api/auth/me", undefined, a)).body.user,
          null,
        );
        assert.equal(
          (
            await request("POST", "/api/auth/login", {
              email: a.email,
              password,
            })
          ).status,
          401,
        );
        assert.equal(
          (
            await request(
              "POST",
              "/api/auth/login",
              { email: a.email, password: "newpass123!" },
              a,
            )
          ).status,
          200,
        );
      },
    );
    await t.test(
      "post delete removes persisted row and updates counts",
      async () => {
        assert.equal(
          (await request("DELETE", `/api/posts/${postId}`, undefined, a))
            .status,
          200,
        );
        const stats = await request("GET", "/api/reports/author-stats");
        assert.equal(
          Number(stats.body.rows.find((row) => row.userId === a.id).postCount),
          0,
        );
      },
    );
    await t.test(
      "account delete verifies password and cascades posts and sessions",
      async () => {
        const post = await request("POST", "/api/posts", draft, a);
        assert.equal(post.status, 201);
        assert.equal(
          (
            await request(
              "DELETE",
              "/api/users/me",
              { password: "wrongpass123!" },
              a,
            )
          ).status,
          400,
        );
        assert.equal(
          (
            await request(
              "DELETE",
              "/api/users/me",
              { password: "newpass123!" },
              a,
            )
          ).status,
          200,
        );
        assert.equal(
          (await request("GET", "/api/auth/me", undefined, a)).body.user,
          null,
        );
        assert.ok(
          !(await request("GET", "/api/posts")).body.posts.some(
            (item) => item.id === post.body.post.id,
          ),
        );
        assert.equal(
          (
            await request("POST", "/api/auth/login", {
              email: a.email,
              password: "newpass123!",
            })
          ).status,
          401,
        );
      },
    );
    await t.test(
      "invalid dates/IDs and absent routes fail clearly",
      async () => {
        assert.equal(
          (
            await request(
              "POST",
              "/api/posts",
              { ...draft, occurredOn: "2026-02-30" },
              b,
            )
          ).status,
          400,
        );
        assert.equal(
          (await request("DELETE", "/api/posts/not-an-id", undefined, b))
            .status,
          400,
        );
        assert.equal((await request("GET", "/api/not-found")).status, 404);
      },
    );
  } finally {
    for (const id of ids)
      await pool.execute("DELETE FROM users WHERE id = ?", [id]);
    await new Promise((resolve) => server.close(resolve));
    await pool.end();
  }
});
