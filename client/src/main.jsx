import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";
import { HomePage, GuidePage, PostDetailPage } from "./pages.jsx";

const icons = {
  grid: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" />
    </>
  ),
  note: (
    <>
      <path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" />
      <path d="M14 3v6h6M8 13h8M8 17h5" />
    </>
  ),
  people: (
    <>
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M22 21v-2a4 4 0 0 0-3-3.87" />
      <circle cx="9" cy="7" r="4" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </>
  ),
  chart: (
    <>
      <path d="M3 3v18h18M8 16v-4M13 16V8M18 16V5" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  search: (
    <>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="m16 16 4.5 4.5" />
    </>
  ),
  arrow: <path d="M5 12h14m-6-6 6 6-6 6" />,
  edit: (
    <>
      <path d="m16 3 5 5-12 12-6 1 1-6zM14 5l5 5" />
    </>
  ),
  trash: (
    <>
      <path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7" />
    </>
  ),
  close: <path d="m6 6 12 12M18 6 6 18" />,
  check: <path d="m5 12 4 4L19 6" />,
  logout: (
    <>
      <path d="M9 3H4v18h5M9 12h12m-5-5 5 5-5 5" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M5 21v-2a7 7 0 0 1 14 0v2" />
    </>
  ),
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M5 19l1.5-1.5M17.5 6.5 19 5" />
    </>
  ),
  location: (
    <>
      <path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z" />
      <circle cx="12" cy="10" r="2.5" />
    </>
  ),
  calendar: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M16 3v4M8 3v4M3 11h18" />
    </>
  ),
  box: (
    <>
      <path d="m12 3 9 5-9 5-9-5 9-5ZM3 8v10l9 5 9-5V8M12 13v10M7.5 5.5l9 5" />
    </>
  ),
};
function Icon({ name, size = 20 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {icons[name]}
    </svg>
  );
}
async function api(path, { body, ...options } = {}) {
  const response = await fetch(`/api${path}`, {
    credentials: "same-origin",
    ...options,
    headers: {
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error("서버에 연결할 수 없어요. 잠시 후 다시 시도해 주세요.");
  }
  if (!response.ok) throw new Error(data.error || "요청을 처리하지 못했어요.");
  return data;
}
function dateText(value, year = false) {
  if (!value) return "아직 등록 없음";
  return new Date(value).toLocaleDateString("ko-KR", {
    ...(year ? { year: "numeric" } : {}),
    month: "2-digit",
    day: "2-digit",
  });
}
function dateInput() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}
function typeText(value) {
  return value === "LOST" ? "분실물" : "습득물";
}
function StatusBadge({ status }) {
  return (
    <span className={`status-badge ${status === "RESOLVED" ? "resolved" : ""}`}>
      {status === "RESOLVED" ? (
        <>
          <Icon name="check" size={11} />
          처리 완료
        </>
      ) : (
        <>
          접수 중<span />
        </>
      )}
    </span>
  );
}
function Dialog({ title, children, onClose, busy, wide = false, subtitle }) {
  const ref = useRef(null);
  useEffect(() => {
    const previous = document.activeElement,
      overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    ref.current
      .querySelector('input,textarea,button,select,[tabindex="0"]')
      ?.focus();
    return () => {
      document.body.style.overflow = overflow;
      previous?.focus();
    };
  }, []);
  function keyDown(event) {
    if (event.key === "Escape" && !busy) onClose();
    if (event.key !== "Tab") return;
    const elements = [
      ...ref.current.querySelectorAll(
        'button,input,textarea,select,[tabindex="0"]',
      ),
    ].filter((el) => !el.disabled && el.offsetParent !== null);
    const first = elements[0],
      last = elements.at(-1);
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first?.focus();
    }
  }
  return (
    <div
      className="dialog-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) onClose();
      }}
    >
      <section
        ref={ref}
        className={`dialog ${wide ? "dialog-wide" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="dialog-title"
        onKeyDown={keyDown}
      >
        <header className="dialog-header">
          <div>
            <h2 id="dialog-title">{title}</h2>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <button
            className="icon-button"
            type="button"
            aria-label="닫기"
            onClick={onClose}
            disabled={busy}
          >
            <Icon name="close" />
          </button>
        </header>
        {children}
      </section>
    </div>
  );
}
function MemberFields({ user, register = false }) {
  return (
    <>
      <label>
        닉네임
        <input
          name="nickname"
          defaultValue={user?.nickname || ""}
          placeholder="게시판에서 사용할 이름"
          maxLength="40"
          required
          autoComplete="nickname"
        />
      </label>
      <div className="form-row">
        <label>
          학번
          <input
            name="studentId"
            defaultValue={user?.studentId || ""}
            placeholder="예: 20507"
            pattern="[0-9]{5}"
            title="숫자 5자리 학번을 입력해 주세요."
            minLength="5"
            maxLength="5"
            inputMode="numeric"
            required
          />
        </label>
        <label>
          입학 연도
          <input
            name="entryYear"
            type="number"
            defaultValue={user?.entryYear || new Date().getFullYear() - 1}
            min="1950"
            max="2100"
            required
          />
        </label>
      </div>
      <label>
        연락처 <span className="field-optional">선택 · 내 프로필에만 표시</span>
        <input
          name="phoneNumber"
          type="tel"
          defaultValue={user?.phoneNumber || ""}
          placeholder="010-0000-0000"
          maxLength="20"
          pattern="[0-9 +\(\)\-]*"
          autoComplete="tel"
        />
      </label>
      {register && (
        <p className="form-footnote left">
          학번, 연락처, 이메일은 다른 사용자에게 공개되지 않아요.
        </p>
      )}
    </>
  );
}
function AuthForm({ mode, error, busy, onModeChange, onSubmit }) {
  const register = mode === "register";
  return (
    <>
      <div className="auth-tabs">
        <button
          type="button"
          className={!register ? "active" : ""}
          onClick={() => onModeChange("login")}
          disabled={busy}
        >
          로그인
        </button>
        <button
          type="button"
          className={register ? "active" : ""}
          onClick={() => onModeChange("register")}
          disabled={busy}
        >
          회원가입
        </button>
      </div>
      <form
        className="form"
        onSubmit={(event) => {
          event.preventDefault();
          const data = Object.fromEntries(new FormData(event.currentTarget));
          if (new TextEncoder().encode(data.password).length > 72) {
            onSubmit(
              null,
              "비밀번호는 UTF-8 기준 72바이트 이내로 입력해 주세요.",
            );
            return;
          }
          if (register) data.entryYear = Number(data.entryYear);
          onSubmit(data);
        }}
      >
        <label>
          이메일
          <input
            name="email"
            type="email"
            placeholder="school@example.com"
            maxLength="254"
            required
            autoComplete="username"
          />
        </label>
        <label>
          비밀번호
          <input
            name="password"
            type="password"
            placeholder={
              register ? "8자 이상 입력해 주세요" : "비밀번호를 입력해 주세요"
            }
            minLength={register ? 8 : undefined}
            required
            autoComplete={register ? "new-password" : "current-password"}
          />
        </label>
        {register && <MemberFields register />}
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <button className="button primary full" disabled={busy}>
          {busy
            ? "잠시만 기다려 주세요…"
            : register
              ? "회원가입하고 시작하기"
              : "로그인"}
          <Icon name="arrow" size={18} />
        </button>
        {!register && (
          <p className="form-footnote">
            로그인하면 분실물과 습득물을 등록하고
            <br />
            내가 작성한 게시글을 관리할 수 있어요.
          </p>
        )}
      </form>
    </>
  );
}
function PostForm({ post, busy, error, onSubmit }) {
  const [postType, setPostType] = useState(post?.postType || "LOST");
  return (
    <form
      className="form"
      onSubmit={(event) => {
        event.preventDefault();
        const data = Object.fromEntries(new FormData(event.currentTarget));
        onSubmit({
          ...data,
          title: data.title.trim(),
          description: data.description.trim(),
          location: data.location.trim(),
          postType,
        });
      }}
    >
      <fieldset className="type-options">
        <legend className="sr-only">게시글 유형</legend>
        <button
          type="button"
          className={postType === "LOST" ? "selected lost" : ""}
          aria-pressed={postType === "LOST"}
          onClick={() => setPostType("LOST")}
        >
          <Icon name="search" size={18} />
          분실물
        </button>
        <button
          type="button"
          className={postType === "FOUND" ? "selected found" : ""}
          aria-pressed={postType === "FOUND"}
          onClick={() => setPostType("FOUND")}
        >
          <Icon name="box" size={18} />
          습득물
        </button>
      </fieldset>
      <label>
        제목
        <input
          name="title"
          defaultValue={post?.title || ""}
          placeholder="어떤 물건인가요? 예: 검은색 무선 이어폰"
          maxLength="100"
          required
        />
      </label>
      <div className="form-row">
        <label>
          {postType === "LOST" ? "잃어버린 장소" : "발견한 장소"}
          <input
            name="location"
            defaultValue={post?.location || ""}
            placeholder="예: 본관 2층 복도"
            maxLength="100"
            required
          />
        </label>
        <label>
          {postType === "LOST" ? "잃어버린 날짜" : "발견한 날짜"}
          <input
            name="occurredOn"
            type="date"
            defaultValue={post?.occurredOn || dateInput()}
            max={dateInput()}
            required
          />
        </label>
      </div>
      <label>
        상세 설명
        <textarea
          name="description"
          defaultValue={post?.description || ""}
          placeholder="색상, 특징, 보관 장소 등 물건을 알아볼 수 있는 정보를 적어주세요."
          maxLength="10000"
          rows="6"
          required
        />
      </label>
      <label>
        진행 상태
        <select name="status" defaultValue={post?.status || "OPEN"}>
          <option value="OPEN">접수 중</option>
          <option value="RESOLVED">처리 완료</option>
        </select>
      </label>
      <div className="public-notice">
        <Icon name="people" size={17} />
        <p>
          게시글은 모두에게 공개돼요. 전화번호, 학번 등 개인정보는 내용에 적지
          말아 주세요. 습득물은 학생부나 교무실에 맡겨주세요.
        </p>
      </div>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <button className="button primary full" disabled={busy}>
        {busy
          ? "저장하고 있어요…"
          : post
            ? "변경 내용 저장"
            : "게시글 등록하기"}
        <Icon name="check" size={18} />
      </button>
    </form>
  );
}
function ProfileForm({ user, busy, error, onSubmit, onDelete }) {
  return (
    <form
      className="form"
      onSubmit={(event) => {
        event.preventDefault();
        const data = Object.fromEntries(new FormData(event.currentTarget));
        data.entryYear = Number(data.entryYear);
        if (
          data.password &&
          new TextEncoder().encode(data.password).length > 72
        ) {
          onSubmit(
            null,
            "새 비밀번호는 UTF-8 기준 72바이트 이내로 입력해 주세요.",
          );
          return;
        }
        if (!data.password) {
          delete data.password;
          delete data.currentPassword;
        }
        onSubmit(data);
      }}
    >
      <div className="profile-summary">
        <div>
          <strong>{user.nickname}</strong>
          <p>{user.email}</p>
          <p>{dateText(user.createdAt, true)} 가입</p>
        </div>
      </div>
      <MemberFields user={user} />
      <details className="password-details">
        <summary>비밀번호 변경</summary>
        <div className="form">
          <label>
            현재 비밀번호
            <input
              name="currentPassword"
              type="password"
              autoComplete="current-password"
              placeholder="현재 비밀번호"
            />
          </label>
          <label>
            새 비밀번호
            <input
              name="password"
              type="password"
              minLength="8"
              autoComplete="new-password"
              placeholder="8자 이상 입력해 주세요"
            />
          </label>
        </div>
      </details>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <button className="button primary full" disabled={busy}>
        {busy ? "저장하고 있어요…" : "프로필 저장"}
        <Icon name="check" size={18} />
      </button>
      <button
        type="button"
        className="text-button danger"
        onClick={onDelete}
        disabled={busy}
      >
        회원 탈퇴
      </button>
    </form>
  );
}
function PostCard({ post, own, onRead, onEdit, onDelete }) {
  return (
    <article
      className={`memo-card post-card ${post.postType === "FOUND" ? "found-card" : "lost-card"} ${post.status === "RESOLVED" ? "resolved-card" : ""}`}
    >
      <div className="memo-card-top">
        <span className={`post-type ${post.postType.toLowerCase()}`}>
          {typeText(post.postType)}
        </span>
        <StatusBadge status={post.status} />
      </div>
      <button
        type="button"
        className="memo-read"
        onClick={() => onRead(post)}
        aria-label={`${post.title} 게시글 읽기`}
      >
        <h3>{post.title}</h3>
        <p>{post.description}</p>
      </button>
      <div className="post-meta">
        <span>장소: {post.location}</span>
        <span>날짜: {dateText(post.occurredOn, true)}</span>
      </div>
      <footer className="memo-card-footer">
        <div className="memo-author">
          <div>
            <strong>{post.authorNickname}</strong>
            <span>{dateText(post.createdAt)}</span>
          </div>
        </div>
        {own ? (
          <div className="card-actions">
            <button
              className="icon-button tiny"
              aria-label={`${post.title} 수정`}
              onClick={() => onEdit(post)}
            >
              수정
            </button>
            <button
              className="icon-button tiny"
              aria-label={`${post.title} 삭제`}
              onClick={() => onDelete(post)}
            >
              삭제
            </button>
          </div>
        ) : null}
      </footer>
    </article>
  );
}
function readPage() {
  const path = window.location.pathname.replace(/\/+$/, "") || "/";
  const search = window.location.search;
  if (path === "/") return { kind: "home", path, search };
  if (path === "/posts") return { kind: "board", path, search };
  if (path === "/posts/new") return { kind: "new", path, search };
  const edit = path.match(/^\/posts\/(\d+)\/edit$/);
  if (edit) return { kind: "edit", id: edit[1], path, search };
  const detail = path.match(/^\/posts\/(\d+)$/);
  if (detail) return { kind: "detail", id: detail[1], path, search };
  const pages = {
    "/login": "login",
    "/signup": "signup",
    "/me": "profile",
    "/me/posts": "mine",
    "/reports/posts": "authors",
    "/reports/members": "stats",
    "/guide": "guide",
  };
  return { kind: pages[path] || "missing", path, search };
}
function usePage() {
  const [page, setPage] = useState(readPage);
  useEffect(() => {
    const onPop = () => setPage(readPage());
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);
  function navigate(url, replace = false) {
    const target = new URL(url, window.location.origin);
    if (target.origin !== window.location.origin) return;
    window.history[replace ? "replaceState" : "pushState"](
      null,
      "",
      target.pathname + target.search,
    );
    setPage(readPage());
    window.scrollTo(0, 0);
  }
  return [page, navigate];
}
function useResource(path, revision) {
  const key = path ? `${path}:${revision}` : "";
  const [state, setState] = useState({
    key: "",
    data: null,
    error: "",
    loading: false,
  });
  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    setState({ key, data: null, error: "", loading: true });
    api(path, { signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted)
          setState({ key, data, error: "", loading: false });
      })
      .catch((error) => {
        if (!controller.signal.aborted)
          setState({ key, data: null, error: error.message, loading: false });
      });
    return () => controller.abort();
  }, [key, path]);
  if (!path) return { data: null, error: "", loading: false };
  return state.key === key ? state : { data: null, error: "", loading: true };
}
function AppLink({ to, navigate, children, ...props }) {
  return (
    <a
      href={to}
      {...props}
      onClick={(event) => {
        if (
          event.button !== 0 ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey
        )
          return;
        event.preventDefault();
        navigate(to);
      }}
    >
      {children}
    </a>
  );
}
function App() {
  const [page, navigate] = usePage();
  const [user, setUser] = useState(null);
  const [sessionLoading, setSessionLoading] = useState(true);
  const [sessionError, setSessionError] = useState("");
  const [sessionRevision, setSessionRevision] = useState(0);
  const [revision, setRevision] = useState(0);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState("");
  const [notice, setNotice] = useState("");
  const [confirm, setConfirm] = useState(null);
  const [profileRevision, setProfileRevision] = useState(0);
  const params = new URLSearchParams(page.search);
  const [search, setSearch] = useState(params.get("q") || "");
  const postType = params.get("postType") || "";
  const status = params.get("status") || "";
  const boardView = page.kind === "board" || page.kind === "mine";
  const profileView = page.kind === "profile" || page.kind === "mine";
  const reportView = page.kind === "authors" || page.kind === "stats";
  const protectedPage = ["new", "edit", "profile", "mine"].includes(page.kind);
  const listingParams = new URLSearchParams();
  if (boardView) {
    for (const key of ["q", "postType", "status"])
      if (params.get(key)) listingParams.set(key, params.get(key));
  }
  if (profileView) listingParams.set("mine", "1");
  const listingPath =
    ["home", "board", "profile", "mine"].includes(page.kind) &&
    (!profileView || user)
      ? `/posts?${listingParams}`
      : null;
  const listing = useResource(listingPath, revision);
  const detail = useResource(
    ["detail", "edit"].includes(page.kind) ? `/posts/${page.id}` : null,
    revision,
  );
  const report = useResource(
    reportView
      ? page.kind === "authors"
        ? "/reports/post-authors"
        : "/reports/author-stats"
      : null,
    revision,
  );
  const posts = listing.data?.posts || [];
  const currentPost = detail.data?.post;
  const safeNextValue = params.get("next");
  const nextPath =
    safeNextValue?.startsWith("/") &&
    !safeNextValue.startsWith("//") &&
    !safeNextValue.includes("\\")
      ? safeNextValue
      : "/me";

  useEffect(() => {
    let active = true;
    api("/auth/me")
      .then((data) => {
        if (active) {
          setUser(data.user);
          setSessionError("");
        }
      })
      .catch((error) => {
        if (active) setSessionError(error.message);
      })
      .finally(() => {
        if (active) setSessionLoading(false);
      });
    return () => {
      active = false;
    };
  }, [sessionRevision]);
  useEffect(() => {
    setFormError("");
    setConfirm(null);
    setSearch(new URLSearchParams(page.search).get("q") || "");
  }, [page.path, page.search]);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 5000);
    return () => clearTimeout(timer);
  }, [notice]);
  useEffect(() => {
    const names = {
      home: "홈",
      board:
        postType === "LOST"
          ? "분실물"
          : postType === "FOUND"
            ? "습득물"
            : "전체 게시글",
      mine: "내 게시글",
      profile: "마이페이지",
      authors: "게시글과 작성자",
      stats: "회원별 통계",
      guide: "이용 안내",
      login: "로그인",
      signup: "회원가입",
      new: "게시글 등록",
      detail: currentPost?.title || "게시글 상세",
      edit: "게시글 수정",
      missing: "페이지 없음",
    };
    document.title = `${names[page.kind]} · 교내 분실물 게시판`;
  }, [page.kind, postType, currentPost?.title]);

  async function mutate(action) {
    setBusy(true);
    setFormError("");
    try {
      await action();
    } catch (error) {
      setFormError(error.message);
    } finally {
      setBusy(false);
    }
  }
  function changed(message) {
    setRevision((value) => value + 1);
    setNotice(message);
    setConfirm(null);
  }
  async function authenticate(data, validationError) {
    if (!data) {
      setFormError(validationError);
      return;
    }
    await mutate(async () => {
      const response = await api(
        page.kind === "signup" ? "/auth/register" : "/auth/login",
        { method: "POST", body: data },
      );
      setUser(response.user);
      changed(
        page.kind === "signup"
          ? "회원가입이 완료되었습니다."
          : "로그인되었습니다.",
      );
      navigate(nextPath, true);
    });
  }
  async function savePost(data) {
    await mutate(async () => {
      const response = await api(
        page.kind === "edit" ? `/posts/${page.id}` : "/posts",
        { method: page.kind === "edit" ? "PATCH" : "POST", body: data },
      );
      changed(
        page.kind === "edit"
          ? "게시글을 수정했습니다."
          : "게시글을 등록했습니다.",
      );
      navigate(`/posts/${response.post.id}`);
    });
  }
  async function saveProfile(data, validationError) {
    if (!data) {
      setFormError(validationError);
      return;
    }
    await mutate(async () => {
      const response = await api("/users/me", { method: "PATCH", body: data });
      setUser(response.user);
      setProfileRevision((value) => value + 1);
      changed("회원 정보를 저장했습니다.");
    });
  }
  async function logout() {
    try {
      await api("/auth/logout", { method: "POST" });
      setUser(null);
      changed("로그아웃되었습니다.");
      navigate("/");
    } catch (error) {
      setNotice(error.message);
    }
  }
  async function toggleStatus(post) {
    await mutate(async () => {
      await api(`/posts/${post.id}`, {
        method: "PATCH",
        body: {
          title: post.title,
          description: post.description,
          postType: post.postType,
          location: post.location,
          occurredOn: post.occurredOn,
          status: post.status === "OPEN" ? "RESOLVED" : "OPEN",
        },
      });
      changed(
        post.status === "OPEN"
          ? "처리 완료로 변경했습니다."
          : "접수 중으로 변경했습니다.",
      );
    });
  }
  function updateQuery(key, value) {
    const query = new URLSearchParams(page.search);
    if (value) query.set(key, value);
    else query.delete(key);
    navigate(
      `${page.kind === "mine" ? "/me/posts" : "/posts"}${query.size ? `?${query}` : ""}`,
    );
  }
  function pageHeading(title, description) {
    return (
      <div className="page-heading">
        <div>
          <h1>{title}</h1>
          {description && <p>{description}</p>}
        </div>
      </div>
    );
  }
  function loading() {
    return (
      <p className="loading-state" role="status">
        불러오는 중입니다.
      </p>
    );
  }
  function resourceError(message) {
    return (
      <div className="page-panel state-card error-state">
        <h2>내용을 불러올 수 없습니다</h2>
        <p>{message}</p>
        <div className="page-actions">
          <button
            className="button secondary"
            onClick={() => {
              if (sessionError) {
                setSessionError("");
                setSessionLoading(true);
                setSessionRevision((value) => value + 1);
              }
              setRevision((value) => value + 1);
            }}
          >
            다시 시도
          </button>
          <AppLink to="/posts" navigate={navigate} className="button secondary">
            게시판으로
          </AppLink>
        </div>
      </div>
    );
  }
  function loginRequired() {
    return (
      <section className="page-panel state-card">
        <h1>로그인이 필요합니다</h1>
        <p>게시글 작성과 내 정보 관리는 로그인 후 이용할 수 있습니다.</p>
        <div className="page-actions">
          <AppLink
            to={`/login?next=${encodeURIComponent(page.path + page.search)}`}
            navigate={navigate}
            className="button primary"
          >
            로그인
          </AppLink>
          <AppLink
            to={`/signup?next=${encodeURIComponent(page.path + page.search)}`}
            navigate={navigate}
            className="button secondary"
          >
            회원가입
          </AppLink>
        </div>
      </section>
    );
  }
  const title =
    page.kind === "mine"
      ? "내 게시글"
      : postType === "LOST"
        ? "분실물 게시판"
        : postType === "FOUND"
          ? "습득물 게시판"
          : "전체 게시글";
  function accountNav() {
    return (
      <nav className="account-nav" aria-label="마이페이지 메뉴">
        <AppLink
          to="/me"
          navigate={navigate}
          className={page.kind === "profile" ? "active" : ""}
        >
          내 정보
        </AppLink>
        <AppLink
          to="/me/posts"
          navigate={navigate}
          className={page.kind === "mine" ? "active" : ""}
        >
          내 게시글
        </AppLink>
      </nav>
    );
  }
  function board() {
    return (
      <>
        <div className="section-heading">
          <div>
            <h1>
              {title}{" "}
              {!listing.loading && !listing.error && (
                <span className="count">{listing.data?.total || 0}개</span>
              )}
            </h1>
            <p>물건 이름, 특징 또는 장소로 검색할 수 있습니다.</p>
          </div>
          <AppLink
            to="/posts/new"
            navigate={navigate}
            className="button primary"
          >
            게시글 등록
          </AppLink>
        </div>
        <section className="page-panel board" aria-label={title}>
          <div className="board-toolbar">
            <div className="board-tabs">
              {[
                ["", "전체"],
                ["LOST", "분실물"],
                ["FOUND", "습득물"],
              ].map(([value, label]) => (
                <button
                  key={value}
                  className={postType === value ? "active" : ""}
                  aria-pressed={postType === value}
                  onClick={() => updateQuery("postType", value)}
                >
                  {label}
                </button>
              ))}
            </div>
            <form
              className="filter-search"
              role="search"
              onSubmit={(event) => {
                event.preventDefault();
                updateQuery("q", search.trim());
              }}
            >
              <label className="status-filter">
                <span className="sr-only">진행 상태 필터</span>
                <select
                  value={status}
                  onChange={(event) =>
                    updateQuery("status", event.target.value)
                  }
                >
                  <option value="">모든 상태</option>
                  <option value="OPEN">접수 중</option>
                  <option value="RESOLVED">처리 완료</option>
                </select>
              </label>
              <label className="search">
                <span className="sr-only">게시글 검색</span>
                <input
                  value={search}
                  maxLength={100}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="물건 이름 또는 장소"
                />
              </label>
              <button className="button secondary" type="submit">
                검색
              </button>
            </form>
          </div>
          {listing.loading ? (
            loading()
          ) : listing.error ? (
            resourceError(listing.error)
          ) : posts.length ? (
            <div className="memo-grid">
              {posts.map((post) => (
                <PostCard
                  key={post.id}
                  post={post}
                  own={user?.id === post.authorId}
                  onRead={(value) => navigate(`/posts/${value.id}`)}
                  onEdit={(value) => navigate(`/posts/${value.id}/edit`)}
                  onDelete={(value) => {
                    setFormError("");
                    setConfirm({ type: "post", post: value });
                  }}
                />
              ))}
            </div>
          ) : (
            <div className="state-card">
              <h2>게시글이 없습니다</h2>
              <p>
                {params.size
                  ? "검색어나 필터를 변경해 보세요."
                  : "첫 번째 분실·습득 소식을 등록해 주세요."}
              </p>
              <button
                className="button secondary"
                onClick={() =>
                  navigate(page.kind === "mine" ? "/me/posts" : "/posts")
                }
              >
                필터 초기화
              </button>
            </div>
          )}
        </section>
      </>
    );
  }
  let content;
  if (protectedPage && sessionLoading) content = loading();
  else if (protectedPage && !user)
    content = sessionError ? resourceError(sessionError) : loginRequired();
  else if (page.kind === "home")
    content = listing.loading ? (
      loading()
    ) : listing.error ? (
      resourceError(listing.error)
    ) : (
      <HomePage posts={posts} user={user} navigate={navigate} />
    );
  else if (page.kind === "guide") content = <GuidePage navigate={navigate} />;
  else if (boardView)
    content =
      page.kind === "mine" ? (
        <>
          {pageHeading("마이페이지", "내 정보와 작성한 게시글을 관리합니다.")}
          {accountNav()}
          {board()}
        </>
      ) : (
        board()
      );
  else if (page.kind === "profile")
    content = (
      <>
        {pageHeading("마이페이지", "회원 정보와 게시글 관리")}
        {accountNav()}
        <div className="account-layout">
          <aside className="account-summary page-panel">
            <h2>{user.nickname}님</h2>
            <p>{user.email}</p>
            <dl>
              <div>
                <dt>내 게시글</dt>
                <dd>{listing.loading ? "확인 중" : `${posts.length}개`}</dd>
              </div>
              <div>
                <dt>접수 중</dt>
                <dd>
                  {listing.loading
                    ? "확인 중"
                    : `${posts.filter((post) => post.status === "OPEN").length}개`}
                </dd>
              </div>
            </dl>
            <AppLink
              to="/me/posts"
              navigate={navigate}
              className="button secondary"
            >
              내 게시글 관리
            </AppLink>
          </aside>
          <section className="account-panel page-panel">
            <h2>내 정보 수정</h2>
            <p className="section-description">
              연락처·학번·이메일은 내 프로필에만 표시됩니다.
            </p>
            <ProfileForm
              key={`${user.id}:${profileRevision}`}
              user={user}
              busy={busy}
              error={formError}
              onSubmit={saveProfile}
              onDelete={() => {
                setFormError("");
                setConfirm({ type: "account" });
              }}
            />
          </section>
        </div>
      </>
    );
  else if (page.kind === "login" || page.kind === "signup")
    content = sessionLoading ? (
      loading()
    ) : user ? (
      <div className="page-panel state-card">
        <h1>이미 로그인되어 있습니다</h1>
        <p>{user.nickname}님, 마이페이지에서 회원 정보를 관리할 수 있습니다.</p>
        <AppLink to={nextPath} navigate={navigate} className="button primary">
          계속하기
        </AppLink>
      </div>
    ) : (
      <div className="auth-page">
        <section className="auth-intro">
          <h1>{page.kind === "signup" ? "회원가입" : "로그인"}</h1>
          <p>
            로그인하면 분실·습득 게시글을 등록하고 내가 작성한 글을 관리할 수
            있습니다.
          </p>
          <ul>
            <li>게시글 조회와 검색은 로그인 없이 이용할 수 있습니다.</li>
            <li>회원의 연락처·이메일·학번은 공개되지 않습니다.</li>
          </ul>
          <AppLink to="/guide" navigate={navigate}>
            이용 안내 보기
          </AppLink>
        </section>
        <section className="auth-panel page-panel">
          <h2>
            {page.kind === "signup" ? "새 계정 만들기" : "이메일로 로그인"}
          </h2>
          <AuthForm
            key={page.kind}
            mode={page.kind === "signup" ? "register" : "login"}
            error={formError}
            busy={busy}
            onModeChange={(mode) =>
              navigate(
                `${mode === "register" ? "/signup" : "/login"}${params.get("next") ? `?next=${encodeURIComponent(nextPath)}` : ""}`,
              )
            }
            onSubmit={authenticate}
          />
        </section>
      </div>
    );
  else if (page.kind === "new" || page.kind === "edit") {
    if (page.kind === "edit" && detail.loading) content = loading();
    else if (page.kind === "edit" && detail.error)
      content = resourceError(detail.error);
    else if (page.kind === "edit" && currentPost.authorId !== user.id)
      content = (
        <div className="page-panel state-card">
          <h1>수정 권한이 없습니다</h1>
          <p>게시글은 작성자만 수정할 수 있습니다.</p>
          <AppLink
            to={`/posts/${currentPost.id}`}
            navigate={navigate}
            className="button secondary"
          >
            게시글로 돌아가기
          </AppLink>
        </div>
      );
    else
      content = (
        <>
          <div className="breadcrumbs">
            <AppLink to="/posts" navigate={navigate}>
              게시판
            </AppLink>
            <span>/</span>
            <span>{page.kind === "edit" ? "수정" : "등록"}</span>
          </div>
          {pageHeading(
            page.kind === "edit" ? "게시글 수정" : "분실·습득 게시글 등록",
            "물건의 특징과 장소, 날짜를 정확히 입력해 주세요.",
          )}
          <div className="form-layout">
            <section className="page-panel form-page">
              <PostForm
                key={page.kind === "edit" ? currentPost.id : "new"}
                post={page.kind === "edit" ? currentPost : null}
                busy={busy}
                error={formError}
                onSubmit={savePost}
              />
              <div className="page-actions">
                <AppLink
                  to={page.kind === "edit" ? `/posts/${page.id}` : "/posts"}
                  navigate={navigate}
                  className="button secondary"
                >
                  취소
                </AppLink>
              </div>
            </section>
            <aside className="form-sidebar page-panel">
              <h2>작성 전 확인</h2>
              <ul>
                <li>분실물인지 습득물인지 유형을 선택해 주세요.</li>
                <li>물건의 색상·특징과 정확한 장소를 적어주세요.</li>
                <li>습득물은 보관한 장소도 함께 안내해 주세요.</li>
                <li>전화번호·학번 등 개인정보는 본문에 적지 마세요.</li>
                <li>물건을 찾거나 전달했다면 처리 완료로 변경해 주세요.</li>
              </ul>
              <AppLink to="/guide" navigate={navigate}>
                자세한 이용 안내
              </AppLink>
            </aside>
          </div>
        </>
      );
  } else if (page.kind === "detail")
    content = detail.loading ? (
      loading()
    ) : detail.error ? (
      resourceError(detail.error)
    ) : (
      <PostDetailPage
        post={currentPost}
        user={user}
        navigate={navigate}
        onDelete={(post) => {
          setFormError("");
          setConfirm({ type: "post", post });
        }}
        onToggleStatus={toggleStatus}
        busy={busy}
        error={formError}
      />
    );
  else if (reportView)
    content = (
      <>
        {pageHeading(
          "조회 및 통계",
          "게시글과 회원 데이터를 연결해 조회합니다.",
        )}
        <nav className="account-nav" aria-label="통계 메뉴">
          <AppLink
            to="/reports/posts"
            navigate={navigate}
            className={page.kind === "authors" ? "active" : ""}
          >
            게시글과 작성자
          </AppLink>
          <AppLink
            to="/reports/members"
            navigate={navigate}
            className={page.kind === "stats" ? "active" : ""}
          >
            회원별 통계
          </AppLink>
        </nav>
        <section className="page-panel">
          <h2>
            {page.kind === "authors" ? "게시글과 작성자" : "회원별 게시글 현황"}
          </h2>
          {report.loading ? (
            loading()
          ) : report.error ? (
            resourceError(report.error)
          ) : (
            <ReportTable
              view={page.kind}
              rows={report.data?.rows || []}
              onRead={(id) => navigate(`/posts/${id}`)}
            />
          )}
        </section>
      </>
    );
  else
    content = (
      <div className="page-panel state-card">
        <h1>페이지를 찾을 수 없습니다</h1>
        <p>주소를 확인하거나 홈으로 이동해 주세요.</p>
        <AppLink to="/" navigate={navigate} className="button primary">
          홈으로
        </AppLink>
      </div>
    );

  const navItems = [
    ["홈", "/"],
    ["전체 게시글", "/posts"],
    ["분실물", "/posts?postType=LOST"],
    ["습득물", "/posts?postType=FOUND"],
    ["조회·통계", "/reports/posts"],
    ["이용 안내", "/guide"],
  ];
  return (
    <>
      <div className="app-shell" inert={confirm ? true : undefined}>
        <header className="site-header">
          <AppLink to="/" navigate={navigate} className="site-brand">
            <strong>교내 분실물</strong>
            <span>분실·습득 게시판</span>
          </AppLink>
          <div className="account-actions">
            {sessionLoading ? (
              <span>로그인 확인 중</span>
            ) : user ? (
              <>
                <span>{user.nickname}님</span>
                <AppLink to="/me" navigate={navigate} className="text-button">
                  마이페이지
                </AppLink>
                <button className="text-button" onClick={logout}>
                  로그아웃
                </button>
              </>
            ) : (
              <>
                <AppLink
                  to="/login"
                  navigate={navigate}
                  className="text-button"
                >
                  로그인
                </AppLink>
                <AppLink
                  to="/signup"
                  navigate={navigate}
                  className="button secondary"
                >
                  회원가입
                </AppLink>
              </>
            )}
            <AppLink
              to="/posts/new"
              navigate={navigate}
              className="button primary"
            >
              게시글 등록
            </AppLink>
          </div>
        </header>
        <nav className="nav" aria-label="주 메뉴">
          {navItems.map(([label, to]) => {
            const active =
              to === "/"
                ? page.kind === "home"
                : to === "/posts"
                  ? page.kind === "board" && !postType
                  : to.includes("postType")
                    ? page.kind === "board" &&
                      postType ===
                        new URLSearchParams(to.split("?")[1]).get("postType")
                    : to === "/guide"
                      ? page.kind === "guide"
                      : reportView;
            return (
              <AppLink
                key={to}
                to={to}
                navigate={navigate}
                className={`nav-link ${active ? "active" : ""}`}
                aria-current={active ? "page" : undefined}
              >
                {label}
              </AppLink>
            );
          })}
        </nav>
        <main className="main">
          <div className="page-content">{content}</div>
        </main>
        <footer className="site-footer">
          <span>교내 분실물 게시판</span>
          <AppLink to="/guide" navigate={navigate}>
            이용 안내
          </AppLink>
          <AppLink to="/reports/posts" navigate={navigate}>
            조회 및 통계
          </AppLink>
        </footer>
      </div>
      {notice && (
        <div className="toast" role="status">
          {notice}
          <button
            className="icon-button tiny"
            onClick={() => setNotice("")}
            aria-label="알림 닫기"
          >
            <Icon name="close" size={16} />
          </button>
        </div>
      )}
      {confirm?.type === "post" && (
        <Dialog
          title="게시글 삭제"
          busy={busy}
          onClose={() => {
            if (!busy) setConfirm(null);
          }}
        >
          <p className="dialog-message">
            ‘{confirm.post.title}’ 게시글을 삭제하시겠습니까? 삭제 후 복구할 수
            없습니다.
          </p>
          {formError && (
            <p className="form-error" role="alert">
              {formError}
            </p>
          )}
          <div className="dialog-actions">
            <button
              className="button secondary"
              disabled={busy}
              onClick={() => setConfirm(null)}
            >
              취소
            </button>
            <button
              className="button danger-button"
              disabled={busy}
              onClick={() =>
                mutate(async () => {
                  await api(`/posts/${confirm.post.id}`, { method: "DELETE" });
                  changed("게시글을 삭제했습니다.");
                  navigate("/me/posts");
                })
              }
            >
              삭제하기
            </button>
          </div>
        </Dialog>
      )}
      {confirm?.type === "account" && (
        <Dialog
          title="회원 탈퇴"
          busy={busy}
          onClose={() => {
            if (!busy) setConfirm(null);
          }}
        >
          <form
            className="form"
            onSubmit={(event) => {
              event.preventDefault();
              const password = new FormData(event.currentTarget).get(
                "password",
              );
              mutate(async () => {
                await api("/users/me", {
                  method: "DELETE",
                  body: { password },
                });
                setUser(null);
                changed("회원 탈퇴가 완료되었습니다.");
                navigate("/");
              });
            }}
          >
            <p className="dialog-message">
              회원 정보와 작성한 모든 게시글이 삭제됩니다. 비밀번호를 입력해
              확인해 주세요.
            </p>
            <label>
              비밀번호 확인
              <input
                name="password"
                type="password"
                autoComplete="current-password"
                required
              />
            </label>
            {formError && (
              <p className="form-error" role="alert">
                {formError}
              </p>
            )}
            <div className="dialog-actions">
              <button
                type="button"
                className="button secondary"
                disabled={busy}
                onClick={() => setConfirm(null)}
              >
                취소
              </button>
              <button className="button danger-button" disabled={busy}>
                회원 탈퇴하기
              </button>
            </div>
          </form>
        </Dialog>
      )}
    </>
  );
}
function ReportTable({ view, rows, onRead }) {
  if (!rows.length)
    return (
      <div className="state-card">
        <h3>아직 모인 기록이 없어요</h3>
        <p>게시글이 등록되면 이곳에서 함께 볼 수 있어요.</p>
      </div>
    );
  return (
    <div className="report">
      <div className="report-caption">
        <span>
          {view === "authors"
            ? "작성자와 연결된 게시글 목록"
            : "게시글이 없는 회원도 함께 표시해요"}
        </span>
        <span>
          총 {rows.length}
          {view === "authors" ? "개" : "명"}
        </span>
      </div>
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              {(view === "authors"
                ? ["게시글", "유형 / 상태", "장소", "작성자"]
                : ["작성자", "전체 게시글", "접수 중", "처리 완료", "최근 수정"]
              ).map((label) => (
                <th key={label} scope="col">
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) =>
              view === "authors" ? (
                <tr key={row.postId}>
                  <td>
                    <button
                      className="report-note-link"
                      onClick={() => onRead(row.postId)}
                    >
                      {row.title}
                      <Icon name="arrow" size={15} />
                    </button>
                  </td>
                  <td>
                    <div className="table-badges">
                      <span
                        className={`post-type ${row.postType.toLowerCase()}`}
                      >
                        {typeText(row.postType)}
                      </span>
                      <StatusBadge status={row.status} />
                    </div>
                  </td>
                  <td className="date-cell">{row.location}</td>
                  <td>
                    <span className="table-author">{row.nickname}</span>
                  </td>
                </tr>
              ) : (
                <tr key={row.userId}>
                  <td>
                    <span className="table-author">
                      <strong>{row.nickname}</strong>
                    </span>
                  </td>
                  <td>
                    <span className="stat-number">{row.postCount}</span>
                    <span className="stat-unit">개</span>
                  </td>
                  <td>
                    <span className="stats-open">{row.openCount}개</span>
                  </td>
                  <td>
                    <span className="stats-resolved">
                      {row.resolvedCount}개
                    </span>
                  </td>
                  <td className="date-cell">
                    {dateText(row.lastUpdatedAt, true)}
                  </td>
                </tr>
              ),
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
createRoot(document.getElementById("root")).render(<App />);
