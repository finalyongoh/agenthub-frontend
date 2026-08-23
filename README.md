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

백엔드가 `http://localhost:8080`에서 떠 있어야 합니다.

```bash
npm install
npm run dev
```

개발 서버는 `/api`, `/oauth2`, `/login/oauth2`를 `localhost:8080`으로 프록시하므로 개발 중에는 별도 설정이 필요 없습니다. 프로덕션 빌드에서 API 주소가 다르면 `VITE_API_BASE_URL`을 지정합니다.

```bash
cp .env.local.example .env.local
```

## 명령

```bash
npm run dev       # 개발 서버
npm run build     # 프로덕션 빌드
npm run preview   # 빌드 결과 확인
npm run lint      # oxlint + eslint
npm run format    # oxfmt
```

## 소셜 로그인

소셜 로그인 버튼은 백엔드 OAuth 시작 URL로 이동합니다. 백엔드에서 `oauth` 프로필과 각 OAuth 앱 client 값이 설정되어 있어야 동작합니다. 자세한 설정은 백엔드 README를 참고합니다.

## 관련 저장소

- [agenthub-backend](https://github.com/finalyongoh/agenthub-backend) — Spring Boot API, GitHub 수집 배치, 주간 리포트
- [agenttrace](https://github.com/finalyongoh/agenttrace) — LangGraph 기반 저장소 분석 에이전트
- [docs](https://github.com/finalyongoh/docs) — 설계 산출물과 문서 리뷰 하네스
