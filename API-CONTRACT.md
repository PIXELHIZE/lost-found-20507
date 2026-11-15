# Lost & Found API contract

Based on the previously submitted SQL assignment. Title: 교내 분실물 게시판. Student: 20507 김하준. DB: lost_found_20507.

Submitted SQL fields: users(id,email,password,nickname,phone_number,entry_year,student_id); lost_found_posts(id,title,post_type,location,occurred_on,description,author_id,status,created_at). post_type LOST/FOUND, status OPEN/RESOLVED. password bcrypt hash. Add updated_at, created_at and hashed cookie sessions. Preserve original tables and fields.

React + Express + MySQL. JSON errors {error: Korean message}. Cookie session lostfound_session, fetch credentials same-origin. DB defaults lost_found_20507; test DB lost_found_test_20507. Public board; owner-only mutation. Contact details only in own profile, never public reports. Dates ISO except occurredOn YYYY-MM-DD.

- GET /api/health -> {ok:true,database:"lost_found_20507"}
- GET /api/auth/me -> {user:null | {id,email,nickname,phoneNumber,entryYear,studentId,createdAt}}
- POST /api/auth/register {email,password,nickname,phoneNumber,entryYear,studentId} -> 201 {user}; creates session.
- POST /api/auth/login {email,password} -> {user}
- POST /api/auth/logout -> {ok:true}
- PATCH /api/users/me {nickname,phoneNumber,entryYear,studentId,password?,currentPassword?} -> {user}; password requires currentPassword.
- DELETE /api/users/me {password} -> {ok:true}; cascade own posts/sessions.
- GET /api/posts?mine=1&q=...&postType=LOST|FOUND&status=OPEN|RESOLVED -> {posts:[{id,title,postType,location,occurredOn,status,description,authorId,authorNickname,createdAt,updatedAt}],total}; mine auth, filters optional. q searches title/description/location. Latest first.
- GET /api/posts/:id -> {post}; public detail, invalid ID400 / absent404, no private contact fields.
- POST /api/posts {title,postType,location,occurredOn,status,description} -> 201 {post}; default status OPEN.
- PATCH /api/posts/:id same fields -> {post}; 403 not owner.
- DELETE /api/posts/:id -> {ok:true}; 403 not owner.
- GET /api/reports/post-authors -> {rows:[{postId,title,postType,location,status,authorId,nickname,updatedAt}]}; original submitted INNER JOIN.
- GET /api/reports/author-stats -> {rows:[{userId,nickname,postCount,openCount,resolvedCount,lastUpdatedAt}]}; LEFT JOIN/GROUP BY, zero-post members included.

email valid<=254; password8–72 UTF-8 bytes; nickname1–40; phoneNumber optional0–20 digits spaces ()+-; entryYear1950–2100; studentId5digit string; title1–100; location1–100; description1–10000; occurredOn valid YYYY-MM-DD not future. IDs positive integers. SQL placeholders; 64kb body; local server3001/Vite5179 origins. Idempotent init, explicit demo seed. Demo hajun@example.com/minseo@example.com/newfriend@example.com / demo1234!, 6 posts, newfriend0posts. Fictitious phone010-0000-0000.
