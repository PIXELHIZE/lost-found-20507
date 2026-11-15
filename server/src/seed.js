import bcrypt from "bcryptjs";
import { pool } from "./db.js";

// All accounts, descriptions and phone numbers below are fictitious demo data.
// Re-running this command preserves existing accounts and posts.
const accounts = [
  { email: "hajun@example.com", nickname: "김하준", studentId: "20507" },
  { email: "minseo@example.com", nickname: "이민서", studentId: "20599" },
  { email: "newfriend@example.com", nickname: "새 친구", studentId: "20598" },
];
const posts = [
  [
    "hajun@example.com",
    "검정색 무선 이어폰 케이스를 찾습니다",
    "LOST",
    "본관 2층 복도",
    "2026-11-13",
    "점심시간 이후 검정색 무선 이어폰 케이스를 잃어버렸습니다. 작은 파란색 별 스티커가 붙어 있어요. 발견하셨다면 교무실에 맡겨 주세요.",
    "OPEN",
  ],
  [
    "minseo@example.com",
    "도서관에서 학생증을 주웠어요",
    "FOUND",
    "도서관 열람실",
    "2026-11-13",
    "창가 열람석 아래에서 학생증을 주웠습니다. 분실하신 분은 도서관 선생님께 본인 확인 후 찾아가 주세요.",
    "OPEN",
  ],
  [
    "hajun@example.com",
    "체육관에 두고 온 회색 후드 집업",
    "LOST",
    "체육관 관람석",
    "2026-11-12",
    "체육 수업이 끝난 뒤 회색 후드 집업을 관람석에 두고 왔습니다. 주머니 안에 작은 메모지가 들어 있습니다.",
    "OPEN",
  ],
  [
    "minseo@example.com",
    "급식실 앞에 있던 파란색 우산",
    "FOUND",
    "급식실 입구",
    "2026-11-12",
    "급식실 입구 우산꽂이 옆에서 파란색 장우산을 발견했습니다. 손잡이에 하얀색 끈이 달려 있습니다. 행정실에 맡겼어요.",
    "OPEN",
  ],
  [
    "hajun@example.com",
    "분실했던 보조배터리를 찾았어요",
    "LOST",
    "컴퓨터 실습실",
    "2026-11-11",
    "책상 아래에 떨어져 있던 보조배터리를 친구가 찾아 주었습니다. 함께 찾아 주신 분들 감사합니다!",
    "RESOLVED",
  ],
  [
    "minseo@example.com",
    "교실에서 발견한 필통, 주인에게 전달 완료",
    "FOUND",
    "본관 2학년 교실",
    "2026-11-10",
    "파란색 필통을 발견해 담임 선생님께 맡겼고, 주인이 찾아갔습니다. 분실물 전달이 완료되었습니다.",
    "RESOLVED",
  ],
];
const connection = await pool.getConnection();
try {
  await connection.beginTransaction();
  const hash = await bcrypt.hash("demo1234!", 12);
  for (const account of accounts) {
    await connection.execute(
      "INSERT IGNORE INTO users (email, password, nickname, phone_number, entry_year, student_id) VALUES (?, ?, ?, ?, ?, ?)",
      [
        account.email,
        hash,
        account.nickname,
        "010-0000-0000",
        2025,
        account.studentId,
      ],
    );
  }
  for (const [
    email,
    title,
    postType,
    location,
    occurredOn,
    description,
    status,
  ] of posts) {
    const [[user]] = await connection.execute(
      "SELECT id FROM users WHERE email = ?",
      [email],
    );
    const [[existing]] = await connection.execute(
      "SELECT id FROM lost_found_posts WHERE author_id = ? AND title = ? LIMIT 1",
      [user.id, title],
    );
    if (!existing)
      await connection.execute(
        "INSERT INTO lost_found_posts (title, post_type, location, occurred_on, description, author_id, status) VALUES (?, ?, ?, ?, ?, ?, ?)",
        [title, postType, location, occurredOn, description, user.id, status],
      );
  }
  await connection.commit();
  console.log(
    "데모 준비 완료: 회원 3명 / 분실물·습득물 게시글 6개 (기존 데이터 유지)",
  );
  console.log(
    "데모 로그인: hajun@example.com, minseo@example.com, newfriend@example.com / demo1234!",
  );
} catch (error) {
  await connection.rollback();
  throw error;
} finally {
  connection.release();
  await pool.end();
}
