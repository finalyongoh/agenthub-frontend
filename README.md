# agenthub-frontend

AgentHub 웹 클라이언트. GitHub에서 수집한 AI agent 오픈소스 저장소를 점수·주간 변화·분석 결과와 함께 탐색하는 화면을 제공합니다.

Vue 3 + Vite 단일 페이지 앱이며, 서버 상태는 [`agenthub-backend`](https://github.com/finalyongoh/agenthub-backend) REST API에서 가져옵니다.

## 화면

### 홈
주간 트렌딩, 인사이트 브리프, 주간 리포트 미리보기를 한 화면에 모았습니다.

![홈](docs/screenshots/02-home.png)

### 트렌딩
카테고리·언어·정렬 필터와 Agent Score, 주간 스타 증가폭을 함께 보여줍니다.

![트렌딩](docs/screenshots/03-trending.png)

### 저장소 상세
README 요약, 인사이트, Agent Score, 언어·스타·포크 지표를 정리합니다. `분석하기`는 AgentTrace 분석 파이프라인을 호출합니다.

![저장소 상세](docs/screenshots/09-repository-detail.png)

### 주간 리포트
백엔드 스케줄러가 주 단위로 생성한 트렌드 리포트를 렌더링합니다.

![주간 리포트](docs/screenshots/04-weekly-radar.png)

### 검색
저장소 이름, 설명, README 요약, 토픽, 언어를 대상으로 검색합니다.

![검색](docs/screenshots/05-search.png)

### 워치리스트
저장한 저장소의 변경 사항이 알림으로 이어집니다.

![워치리스트](docs/screenshots/07-watchlist.png)

### 커뮤니티
게시글과 댓글, 저장소별 Discussion을 다룹니다.

![커뮤니티](docs/screenshots/06-community.png)

### 마이페이지
저장한 저장소, 작성 게시글, 읽지 않은 알림을 요약합니다.

![마이페이지](docs/screenshots/08-mypage.png)

### 로그인
이메일 로그인과 GitHub·Google 소셜 로그인을 지원합니다.

![로그인](docs/screenshots/01-login.png)

## 구성

```text
src/
  views/        화면 단위 컴포넌트 (18개)
  components/   레이아웃, 저장소 카드, 점수 도움말, 신고 버튼
  lib/api.js    인증 상태와 API 클라이언트 (auth, repository, trendReport, community, discussion, notification, report)
  router/       인증 가드 (requiresAuth, guestOnly)
```

인증 토큰은 `localStorage`에 저장하고 `apiRequest`가 모든 요청에 `Authorization` 헤더를 붙입니다. 401 응답을 받으면 세션을 비우고 `agenthub:auth-expired` 이벤트를 발생시킵니다.

## 로컬 실행

Node.js **24.22.3**을 사용합니다 (`.node-version`, `package.json` engines, Docker 빌드 이미지와 동일). 잠금 파일을 기준으로 설치하며, 실제 데이터를 조회할 때는 백엔드가 `http://localhost:8080`에서 떠 있어야 합니다.

```bash
npm ci
npm run dev
```

개발 서버는 `/api`, `/oauth2`, `/login/oauth2`를 `localhost:8080`으로 프록시하므로 개발 중에는 별도 설정이 필요 없습니다. 프로덕션 빌드에서 API 주소가 다르면 `VITE_API_BASE_URL`을 지정합니다.

```bash
cp .env.local.example .env.local
```

별도 API 주소로 배포할 때는 `.env.production.example`을 `.env.production`으로 복사하고 `VITE_API_BASE_URL`을 설정한 뒤 빌드합니다. `VITE_*` 값은 브라우저 번들에 공개되므로 비밀번호·API 키·인증 토큰을 넣지 않습니다. 실제 `.env`와 `.env.*` 파일은 Git과 Docker 빌드 컨텍스트에서 제외하고 예제만 공유합니다.

세 저장소를 함께 설치하고 실행하는 방법은 백엔드의 [개발 환경 안내](../agenthub-backend/dev/README.md)를 참고합니다. VS Code 확장 추천과 공용 formatter/linter 설정은 `.vscode/`에 포함되어 있으며 개인 경로가 필요하지 않습니다.

## 명령

```bash
npm run dev       # 개발 서버
npm run build     # 프로덕션 빌드
npm run preview   # 빌드 결과 확인
npm run check     # oxlint + eslint + 포맷 검증 (파일 변경 없음)
npm run lint      # oxlint + eslint 자동 수정
npm run format    # oxfmt
npm test          # Vitest: API 세션·실패 처리, 로그인/OAuth 컴포넌트
npm run test:e2e  # Playwright Chromium: 인증 가드, 세션 만료, Mermaid 렌더링
npm audit         # 개발 의존성 포함 취약점 점검
```

브라우저 테스트를 처음 실행할 때는 `npx playwright install chromium`으로 테스트용 브라우저를 설치합니다. Linux CI에서 OS 라이브러리까지 필요하면 `npx playwright install --with-deps chromium`을 사용합니다. E2E는 `127.0.0.1:4175`에서 독립 개발 서버를 실행하며, 포트가 사용 중이면 실패합니다. 모든 API 요청과 외부 HTTP 요청을 가로채므로 실행 중인 백엔드나 데이터베이스가 필요하지 않습니다. 실패 trace는 `test-results/`에 남습니다.

변경 후에는 `npm run check`, `npm test`, `npm run test:e2e`, `npm run build`, `npm audit`를 실행합니다. `npm run check`는 테스트를 포함하지 않는 읽기 전용 검사 명령입니다.

Mermaid 12의 보안 수정 버전을 사용하며 기존 다이어그램의 dagre 레이아웃과 classic 스타일을 명시했습니다. Mermaid를 사용하는 분석 보고서는 ES2024 / Safari 17.4 이상을 요구합니다 ([업스트림 릴리스 안내](https://github.com/mermaid-js/mermaid/releases/tag/mermaid%4012.0.0)).

## 소셜 로그인

소셜 로그인 버튼은 백엔드 OAuth 시작 URL로 이동합니다. 백엔드에서 `oauth` 프로필과 각 OAuth 앱 client 값이 설정되어 있어야 동작합니다. 자세한 설정은 백엔드 README를 참고합니다.

## 관련 저장소

- [agenthub-backend](https://github.com/finalyongoh/agenthub-backend) — Spring Boot API, GitHub 수집 배치, 주간 리포트
- [agenttrace](https://github.com/finalyongoh/agenttrace) — LangGraph 기반 저장소 분석 에이전트
- [docs](https://github.com/finalyongoh/docs) — 설계 산출물과 문서 리뷰 하네스
