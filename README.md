# 교내 분실물 게시판

20507 김하준의 데이터베이스 연동 프로젝트입니다. 클래스룸에 제출한 SQL 과제의 **교내 분실물 게시판** 설계를 바탕으로 React 화면, Express API, MySQL 저장소를 연결했습니다. 기존 `users`와 `lost_found_posts` 테이블 및 필드 이름을 유지합니다.

분실한 물건을 찾거나 습득한 물건을 알리는 공개 게시판입니다. 누구나 게시글을 읽고 검색할 수 있으며, 로그인하면 글을 작성할 수 있습니다. 수정과 삭제는 작성자만 가능합니다. 회원의 이메일·연락처·학번은 공개 게시판과 JOIN 결과에 표시하지 않습니다.

## 주요 기능

- 이메일 회원가입, 로그인·로그아웃, 내 프로필 조회·수정, 비밀번호 확인 후 회원 탈퇴
- 분실·습득 글 작성·조회·수정·삭제
- 제목·내용·장소 검색, 분실/습득 및 진행/해결 상태 필터, 내 글 모아보기
- 게시글과 작성자를 연결하는 INNER JOIN 조회
- 글을 작성하지 않은 회원도 포함하는 LEFT JOIN·GROUP BY 통계
- bcrypt 비밀번호 해시, 쿠키 세션, 작성자 권한 검사, SQL 매개변수 바인딩

## 화면 구성

각 화면은 고유 주소로 열리며 새로고침과 뒤로 가기를 지원합니다.

| 화면 | 주소 |
| --- | --- |
| 홈: 검색·최근 글·게시판 현황 | `/` |
| 전체·분실물·습득물 목록 | `/posts` |
| 게시글 상세 | `/posts/:id` |
| 등록·수정 | `/posts/new`, `/posts/:id/edit` |
| 로그인·회원가입 | `/login`, `/signup` |
| 마이페이지·내 게시글 | `/me`, `/me/posts` |
| 게시글과 작성자 JOIN | `/reports/posts` |
| 회원별 통계 JOIN | `/reports/members` |
| 이용 안내·FAQ | `/guide` |

본문·입력창·버튼은 16px, 보조 정보는 최소 14px로 구성했습니다.

## 실행 환경

- Node.js 22.12 이상과 npm
- MySQL 8.4 LTS 서버
- 데이터베이스 이름: `lost_found_20507`

학교 실습실에서 MySQL 서버를 먼저 실행하세요. MySQL이 이미 `127.0.0.1:3306`에서 실행 중이면 기존 서버를 사용합니다. 서버를 두 개 실행하면 포트가 충돌할 수 있습니다.

Windows에서는 MySQL 실행과 접속 설정을 확인한 뒤 루트의 `start-school.cmd`를 실행해 설치·초기화·빌드·서버 시작을 한 번에 진행할 수도 있습니다. 시연 데이터를 함께 준비하려면 명령 프롬프트에서 `start-school.cmd --demo`를 실행합니다. 이 도구는 MySQL 서버 자체를 설치하거나 시작하지 않습니다.

## 학교 컴퓨터에서 실행

저장소를 내려받아 압축을 풀거나 Git으로 복제한 뒤, 프로젝트 루트에서 명령 프롬프트를 열고 실행합니다.

```bat
npm ci
copy Server\.env.example Server\.env
npm run db:init
npm run build
npm start
```

`Server/.env`의 MySQL 접속 정보를 학교 컴퓨터에 맞게 수정한 뒤 `db:init`을 실행하세요. 기본 예시는 로컬 MySQL의 3306 포트, `root` 사용자, 빈 비밀번호를 가정합니다. 비밀번호가 설정되어 있다면 해당 값을 입력해야 합니다. `.env`는 Git에 올리지 않습니다.

```dotenv
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=lost_found_20507
PORT=3001
CLIENT_PORT=5179
COOKIE_SECURE=false
```

브라우저에서 **http://localhost:3001**을 엽니다. `npm start`는 빌드한 React 화면과 API를 같은 서버에서 제공합니다. 실행 중인 터미널은 유지하고, 종료할 때 `Ctrl+C`를 누릅니다.

macOS·Linux에서는 복사 명령을 다음과 같이 바꿉니다.

```sh
cp Server/.env.example Server/.env
```

시연용 데이터가 필요하면 초기화 이후 아래 명령을 추가로 실행합니다. 직접 회원가입해서 평가할 때는 생략해도 됩니다.

```sh
npm run db:seed
```

시연용 계정은 `hajun@example.com`, `minseo@example.com`, `newfriend@example.com`이며 비밀번호는 모두 `demo1234!`입니다. `newfriend`는 글 0개 회원으로 LEFT JOIN 결과를 확인할 수 있습니다. 시연 데이터의 연락처는 가상 번호입니다. 평가 순서는 [시연 안내](docs/demo-guide.md)를 확인하세요.

## 개발과 테스트

```sh
npm run dev
```

개발할 때는 이 명령으로 React 개발 서버와 Express를 실행하고 http://127.0.0.1:5179 에 접속합니다. 평가할 때는 위의 `build`와 `start` 순서를 사용하면 됩니다.

통합 테스트는 실제 MySQL을 사용합니다. MySQL과 `Server/.env`의 접속 설정을 준비한 뒤 실행합니다.

```sh
npm test
```

테스트는 자동으로 `lost_found_test_20507`을 만들고 사용하므로 제출용 `lost_found_20507`과 분리됩니다. DB 사용자에게 데이터베이스 생성 권한이 필요합니다. 테스트 성공 여부는 실행 결과로 확인하며, 자세한 내용은 [시연 안내](docs/demo-guide.md)를 확인하세요.

현재 빌드와 실제 MySQL 테스트 16개가 통과했습니다. 브라우저에서 확인한 범위와 실행 환경은 [검증 기록](docs/verification.md)에 정리했습니다.

## 기존 SQL 과제와 이번 구현

기존 제출물은 회원과 분실물 게시글의 테이블 설계, 데이터 입력·조회·수정·삭제, 작성자 정보를 결합하는 SQL을 담고 있습니다. 이번에는 그 테이블과 필드를 실제 웹 서비스에 연결하고 회원 인증·작성자 권한을 추가했습니다. 기존 INNER JOIN 결과 외에 회원별 글 수와 상태를 보여주는 LEFT JOIN 통계를 구성하여 최신 공지의 JOIN 결과 2개 조건을 충족하도록 만들었습니다.

과제 조건과 구현 연결은 [요구사항](docs/requirements.md)에 정리했습니다. 원본 과제 파일과 개인 자료는 이 저장소에 포함하지 않습니다.

## 파일 구성

```text
Client/                 React 화면
Server/src/             Express API와 DB 초기화·시연 데이터
Server/test/            MySQL 통합 테스트
Server/database/        데이터베이스 설계와 SQL
docs/requirements.md    과제 조건과 구현 범위
docs/demo-guide.md      학교 실행·평가 순서
docs/submission-comment.txt  비공개 댓글 초안
scripts/                개발 실행·제출 압축 도구
```

GitHub 저장소는 [PIXELHIZE/lost-found-20507](https://github.com/PIXELHIZE/lost-found-20507)입니다. 학번·이름과 저장소 주소를 포함한 [비공개 댓글 내용](docs/submission-comment.txt)을 제공합니다.
