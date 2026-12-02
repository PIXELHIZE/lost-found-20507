import React from "react";

function PageLink({ to, navigate, children, className, ...props }) {
  return (
    <a
      href={to}
      className={className}
      onClick={(event) => {
        if (
          event.defaultPrevented ||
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
      {...props}
    >
      {children}
    </a>
  );
}

function dateLabel(value, includeTime = false) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("ko-KR", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    ...(includeTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  });
}

function PostLabels({ post }) {
  return (
    <div className="post-labels">
      <span
        className={`post-type ${post.postType === "LOST" ? "lost" : "found"}`}
      >
        {post.postType === "LOST" ? "분실물" : "습득물"}
      </span>
      <span
        className={`status-badge ${post.status === "RESOLVED" ? "resolved" : ""}`}
      >
        {post.status === "RESOLVED" ? "처리 완료" : "접수 중"}
      </span>
    </div>
  );
}

export function HomePage({ posts = [], user, navigate }) {
  const list = posts || [];
  const lostOpen = list.filter(
    (post) => post.postType === "LOST" && post.status === "OPEN",
  ).length;
  const foundOpen = list.filter(
    (post) => post.postType === "FOUND" && post.status === "OPEN",
  ).length;
  const resolved = list.filter((post) => post.status === "RESOLVED").length;
  const recent = [...list]
    .sort(
      (a, b) => new Date(b.createdAt) - new Date(a.createdAt) || b.id - a.id,
    )
    .slice(0, 4);

  return (
    <div className="home-page">
      <section className="home-intro panel">
        <div className="page-heading">
          <div>
            <h1>교내 분실물 찾기</h1>
            <p>
              잃어버린 물건과 습득한 물건을 검색하고, 학교 안의 보관 정보를
              확인하세요.
            </p>
          </div>
          <div className="page-actions">
            <PageLink
              to="/posts/new"
              navigate={navigate}
              className="button primary"
            >
              게시글 등록
            </PageLink>
            <PageLink
              to="/guide"
              navigate={navigate}
              className="button secondary"
            >
              이용 안내
            </PageLink>
          </div>
        </div>
        <form
          className="home-search"
          onSubmit={(event) => {
            event.preventDefault();
            const query = String(
              new FormData(event.currentTarget).get("q") || "",
            ).trim();
            navigate(
              query ? `/posts?q=${encodeURIComponent(query)}` : "/posts",
            );
          }}
        >
          <label htmlFor="home-search-input">물건이나 장소로 검색</label>
          <div>
            <input
              id="home-search-input"
              name="q"
              type="search"
              maxLength={100}
              placeholder="예: 무선 이어폰, 도서관, 2층 복도"
            />
            <button className="button primary" type="submit">
              검색
            </button>
          </div>
        </form>
      </section>

      <section className="summary-grid" aria-label="게시판 현황">
        {[
          {
            label: "접수 중인 분실물",
            count: lostOpen,
            description: "아직 찾고 있는 물건",
            to: "/posts?postType=LOST&status=OPEN",
          },
          {
            label: "접수 중인 습득물",
            count: foundOpen,
            description: "주인을 기다리는 물건",
            to: "/posts?postType=FOUND&status=OPEN",
          },
          {
            label: "처리 완료",
            count: resolved,
            description: "찾거나 전달을 마친 게시글",
            to: "/posts?status=RESOLVED",
          },
        ].map((item) => (
          <PageLink
            key={item.to}
            to={item.to}
            navigate={navigate}
            className="summary-card panel"
          >
            <span>{item.label}</span>
            <strong>
              {item.count}
              <span>건</span>
            </strong>
            <span>{item.description}</span>
          </PageLink>
        ))}
      </section>

      <div className="home-columns">
        <section
          className="panel recent-panel"
          aria-labelledby="recent-posts-heading"
        >
          <div className="section-heading">
            <h2 id="recent-posts-heading">최근 등록된 게시글</h2>
            <PageLink to="/posts" navigate={navigate} className="text-link">
              전체 보기
            </PageLink>
          </div>
          {recent.length ? (
            <div className="recent-list">
              {recent.map((post) => (
                <PageLink
                  key={post.id}
                  to={`/posts/${post.id}`}
                  navigate={navigate}
                  className="recent-row"
                >
                  <div className="recent-main">
                    <PostLabels post={post} />
                    <h3>{post.title}</h3>
                    <p>{post.description}</p>
                  </div>
                  <div className="recent-meta">
                    <span>{post.location}</span>
                    <span>{dateLabel(post.occurredOn)}</span>
                    <span>작성자 {post.authorNickname}</span>
                  </div>
                </PageLink>
              ))}
            </div>
          ) : (
            <div className="state-card">
              <h3>등록된 게시글이 없습니다.</h3>
              <p>분실하거나 습득한 물건이 있다면 첫 게시글을 등록해 주세요.</p>
            </div>
          )}
        </section>

        <aside
          className="panel home-help"
          aria-labelledby="quick-start-heading"
        >
          <h2 id="quick-start-heading">이렇게 이용하세요</h2>
          <ol className="home-steps">
            <li className="home-step">
              <h3>게시글 먼저 확인</h3>
              <p>
                물건 이름과 장소를 검색해 이미 올라온 소식이 있는지 살펴보세요.
              </p>
            </li>
            <li className="home-step">
              <h3>분실·습득 글 등록</h3>
              <p>
                날짜와 장소, 물건의 특징을 적고 보관 정보가 있다면 함께
                알려주세요.
              </p>
            </li>
            <li className="home-step">
              <h3>찾은 뒤 상태 변경</h3>
              <p>
                물건을 찾거나 전달했다면 내 게시글을 처리 완료로 변경하세요.
              </p>
            </li>
          </ol>
          <div className="page-actions">
            <PageLink
              to={user ? "/me/posts" : "/login"}
              navigate={navigate}
              className="button secondary"
            >
              {user ? "내 게시글 관리" : "로그인"}
            </PageLink>
            <PageLink to="/guide" navigate={navigate} className="text-link">
              자세한 이용 안내
            </PageLink>
          </div>
        </aside>
      </div>
    </div>
  );
}

export function GuidePage({ navigate }) {
  return (
    <div className="guide-page">
      <div className="page-heading">
        <div>
          <h1>이용 안내</h1>
          <p>게시글 등록부터 물건 확인과 처리 완료까지의 이용 방법입니다.</p>
        </div>
        <PageLink
          to="/posts/new"
          navigate={navigate}
          className="button primary"
        >
          게시글 등록
        </PageLink>
      </div>
      <div className="guide-layout">
        <section className="guide-section panel">
          <h2>물건을 잃어버렸을 때</h2>
          <ol className="guide-steps">
            <li>
              <h3>습득물 게시글을 검색하세요.</h3>
              <p>
                물건 이름이나 마지막으로 방문한 장소를 검색하고, 날짜와 특징을
                함께 확인합니다.
              </p>
            </li>
            <li>
              <h3>찾는 글을 등록하세요.</h3>
              <p>
                게시글 등록에서 ‘분실물’을 선택하고 물건의 종류, 분실 장소와
                날짜를 적습니다. 확인에 필요한 특징은 구체적으로 작성합니다.
              </p>
            </li>
            <li>
              <h3>물건을 확인하고 상태를 바꾸세요.</h3>
              <p>
                보관 장소의 담당자 또는 선생님에게 안내를 받아 물건을
                확인합니다. 돌려받은 뒤에는 내 게시글을 ‘처리 완료’로
                변경합니다.
              </p>
            </li>
          </ol>
          <PageLink
            to="/posts?postType=FOUND"
            navigate={navigate}
            className="button secondary"
          >
            습득물 확인
          </PageLink>
        </section>
        <section className="guide-section panel">
          <h2>물건을 주웠을 때</h2>
          <ol className="guide-steps">
            <li>
              <h3>보관과 전달 방법을 확인하세요.</h3>
              <p>
                물건을 임의로 사용하지 말고 담당 선생님에게 보관 방법을
                확인합니다. 보관 장소가 바뀌면 게시글도 수정합니다.
              </p>
            </li>
            <li>
              <h3>습득한 물건을 등록하세요.</h3>
              <p>
                ‘습득물’을 선택하고 발견한 장소와 날짜, 물건의 특징과 현재 보관
                장소를 작성합니다.
              </p>
            </li>
            <li>
              <h3>주인을 확인한 뒤 전달하세요.</h3>
              <p>
                상대가 물건의 특징이나 소유를 확인할 수 있는지 살펴보고,
                담당자의 안내에 따라 전달합니다. 전달을 마치면 ‘처리 완료’로
                변경합니다.
              </p>
            </li>
          </ol>
          <PageLink
            to="/posts?postType=LOST"
            navigate={navigate}
            className="button secondary"
          >
            분실물 확인
          </PageLink>
        </section>
      </div>
      <section className="guide-section panel notice-box">
        <h2>게시글 작성 시 확인해 주세요</h2>
        <ul>
          <li>
            게시글의 제목과 내용은 누구나 볼 수 있습니다. 전화번호·학번·비밀번호
            등 개인정보는 적지 마세요.
          </li>
          <li>
            본인이 작성한 글만 수정하거나 삭제할 수 있습니다. 공개된 글의
            내용이나 장소가 바뀌면 직접 수정해 주세요.
          </li>
          <li>
            회원 탈퇴 시 본인의 게시글도 함께 삭제됩니다. 필요한 내용을 확인한
            후 탈퇴해 주세요.
          </li>
        </ul>
      </section>
      <section className="guide-section panel">
        <h2>자주 묻는 질문</h2>
        <div className="faq-list">
          <details>
            <summary>로그인하지 않아도 글을 볼 수 있나요?</summary>
            <p>
              전체 게시글과 분실물·습득물 목록, 상세 내용, 통계는 로그인하지
              않아도 확인할 수 있습니다. 글 등록과 내 정보 관리는 로그인이
              필요합니다.
            </p>
          </details>
          <details>
            <summary>장소나 날짜를 잘못 입력했어요.</summary>
            <p>
              로그인 후 내 게시글 또는 상세 화면에서 ‘게시글 수정’을 선택하세요.
              작성자 본인이 제목·내용·장소·날짜와 진행 상태를 바꿀 수 있습니다.
            </p>
          </details>
          <details>
            <summary>처리 완료한 글도 다시 수정할 수 있나요?</summary>
            <p>
              네. 처리 완료는 게시글을 삭제하는 기능이 아닙니다. 필요한 경우
              게시글 수정 화면에서 다시 ‘접수 중’으로 바꾸거나 내용을 수정할 수
              있습니다.
            </p>
          </details>
          <details>
            <summary>이메일과 연락처가 다른 사람에게 보이나요?</summary>
            <p>
              이메일·연락처·학번은 본인의 마이페이지에서만 표시됩니다. 게시글과
              공개 조회 화면에는 닉네임만 표시됩니다.
            </p>
          </details>
        </div>
      </section>
    </div>
  );
}

export function PostDetailPage({
  post,
  user,
  navigate,
  onDelete,
  onToggleStatus,
  busy = false,
  error,
}) {
  if (!post) return null;
  const own = Number(user?.id) === Number(post.authorId);
  return (
    <article className="post-detail-page panel">
      <nav className="breadcrumbs" aria-label="현재 위치">
        <PageLink to="/posts" navigate={navigate}>
          전체 게시글
        </PageLink>
        <span aria-hidden="true">/</span>
        <span>게시글 상세</span>
      </nav>
      <div className="page-heading">
        <div>
          <PostLabels post={post} />
          <h1>{post.title}</h1>
        </div>
      </div>
      <dl className="detail-facts">
        <div>
          <dt>{post.postType === "LOST" ? "분실 장소" : "습득 장소"}</dt>
          <dd>{post.location}</dd>
        </div>
        <div>
          <dt>{post.postType === "LOST" ? "분실 날짜" : "습득 날짜"}</dt>
          <dd>{dateLabel(post.occurredOn)}</dd>
        </div>
        <div>
          <dt>작성자</dt>
          <dd>{post.authorNickname}</dd>
        </div>
        <div>
          <dt>최근 수정</dt>
          <dd>{dateLabel(post.updatedAt, true)}</dd>
        </div>
      </dl>
      <div className="detail-body">
        <h2>상세 내용</h2>
        <p>{post.description}</p>
      </div>
      <div className="notice-box detail-guidance">
        <p>
          물건을 확인하거나 돌려받을 때는 게시글의 보관 정보를 확인하고 담당자
          또는 선생님의 안내를 받아 주세요.
        </p>
      </div>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <footer className="detail-footer">
        <PageLink to="/posts" navigate={navigate} className="button secondary">
          목록으로
        </PageLink>
        {own && (
          <div className="page-actions">
            <button
              type="button"
              className="button secondary"
              onClick={() => navigate(`/posts/${post.id}/edit`)}
              disabled={busy}
            >
              게시글 수정
            </button>
            <button
              type="button"
              className="button primary"
              onClick={() => onToggleStatus(post)}
              disabled={busy}
            >
              {busy
                ? "처리 중…"
                : post.status === "OPEN"
                  ? "처리 완료로 변경"
                  : "접수 중으로 변경"}
            </button>
            <button
              type="button"
              className="button danger-button"
              onClick={() => onDelete(post)}
              disabled={busy}
            >
              삭제
            </button>
          </div>
        )}
      </footer>
    </article>
  );
}
