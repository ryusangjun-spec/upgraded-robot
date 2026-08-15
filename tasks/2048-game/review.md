# 리뷰: 2048 게임 (Review 단계 산출물)

테스트 환경: `python -m http.server 8000`으로 로컬 정적 서버 구동 후, 브라우저 자동화 도구(Claude Browser pane)로 `game.html`, `index.html`, `post.html`을 실제 조작하며 확인. 일부 항목은 `js/game-state.js`, `js/game-render.js`를 `import()`로 콘솔에 직접 로드해 순수 함수 단위 검증도 병행했다.

> 참고: 테스트 중 브라우저 자동화 도구의 스크린샷 캡처가 스크롤된 상태에서 헤더가 화면 하단에 나타나거나 콘텐츠가 잘려 보이는 등 실제와 다른 이미지를 반환하는 경우가 있었다. 이런 경우 `getBoundingClientRect()` / `getComputedStyle()` / `scrollWidth` 등 DOM 값으로 교차 검증했고, 실제로는 정상(sticky 헤더 top:0 고정, 375px 뷰포트에서 실제 콘텐츠 폭 375px로 오버플로 없음)임을 확인했다. 아래 결과는 모두 DOM/CSS 값으로 교차 검증된 것만 기록했다.

## 1. 실제 플레이 (방향키, 점수, 새 게임, 새로고침 유지)

- **4방향 이동/병합**: 통과. `ArrowUp/Down/Left/Right` 각각 콘솔에서 보드 상태(`.tile` dataset)를 읽어 검증.
  - 예: `[[0,0,0,0],[0,0,0,0],[2,0,2,0],[0,0,0,0]]` 상태에서 `ArrowDown` → 두 타일이 최하단 행으로 이동 (`[2,2,2,0]`, 새 타일 스폰 포함), 이어서 `ArrowRight` → 인접한 두 2가 합쳐져 `4` 생성, 점수 `+4` 정상 반영.
- **페이지 스크롤 방지(`preventDefault`)**: 통과. 방향키 입력 전후 `window.scrollY` 비교 결과 변화 없음. 단, 브라우저 자동화 도구의 `key` 액션에 `"Down"` 같은 축약 텍스트를 넘기면 `event.key`가 빈 문자열로 전달되어 게임이 반응하지 않는 것처럼 보이는 현상이 있었음(자동화 도구의 이슈였고, `"ArrowDown"` 등 정식 키 이름을 쓰면 정상 동작 — 실제 사이트 버그 아님, 테스트 방법 이슈였음을 명시).
- **점수 병합 규칙**: 통과. `moveBoard`가 반환한 `scoreGain`이 누적 점수에 정확히 반영됨. 3연속 동일값(`[2,2,2,0]`) left 이동 시 `[4,2,0,0]`, `scoreGain:4`로 2회 연속 병합 금지 규칙도 정상.
- **"새 게임" 버튼**: 통과. 클릭 시 현재 점수 0으로 초기화, 보드 재생성. 최고 점수(BEST)는 리셋되지 않고 유지됨을 확인(점수 20 도달 후 새 게임 클릭 → SCORE 0, BEST 20 유지).
- **새로고침 후 최고 점수 유지**: 통과. 점수 20 달성(`localStorage.getItem("game2048BestScore")` === "20") 후 페이지를 완전히 다시 로드해도 BEST 값이 20으로 유지되고, SCORE는 0으로 새 게임 시작됨을 확인.

## 2. 엣지 케이스 (승리/게임오버 로직)

`js/game-state.js`를 `import()`로 콘솔에 로드해 직접 함수 호출로 검증(게임 UI 클로저 내부 상태를 외부에서 주입하기 어려워, 지침에 따라 로직 함수를 직접 호출하는 방식 + `js/game.js` 소스 정적 검토를 병행).

- `hasWon(board)`: 2048 타일이 포함된 보드에서 `true` 반환 — 통과.
- `isGameOver(board)`: 빈 칸 없고 어떤 방향으로도 이동 불가능한 보드(`[[2,4,2,4],[4,2,4,2],[2,4,2,4],[4,2,4,8]]`)에서 `true`, `canMove`는 `false` — 통과.
- `isGameOver(board)` 음성 확인: 빈 칸은 없지만 한 군데(마지막 두 칸 `4,4`) 병합 가능한 보드에서는 `false` 반환 — 통과 (거의 꽉 찬 상태에서 오탐 없음).
- `spawnRandomTile(board)`: 빈 칸이 전혀 없는 보드에서 호출 시 원본과 동일한(변경 없는) 보드를 반환 — 통과.
- `js/game-render.js`의 `renderMessage()`를 직접 호출해 `status:"won"` → 오버레이 노출 + "계속하기" 버튼 노출 + 텍스트 "2048 타일을 만들었습니다! 계속 진행할까요?" 정상 렌더 확인. `status:"over"` → 오버레이 노출 + 계속하기 버튼 숨김 + "더 이상 이동할 수 없습니다. 게임 오버!" 텍스트 정상 렌더 확인.
- `js/game.js` 정적 검토: `handleMove`에서 매 이동 후 `computeStatus(board)`를 호출해 `isGameOver` → `hasWon`(단, `winAcknowledged`가 false일 때만) 순으로 상태를 결정하고 `renderMessage`로 연결하는 배선은 올바르게 되어 있음. `continueButton` 클릭 시 `winAcknowledged = true`로 전환되어 이후 같은 판에서 승리 오버레이가 다시 뜨지 않는 것도 확인.
- **엣지 케이스(경미) 발견**: `computeStatus`가 `isGameOver`를 `hasWon`보다 먼저 검사한다. 만약 2048 타일을 만드는 바로 그 이동으로 보드가 동시에 꽉 차고 더 이상 이동도 불가능해지는 경우(드문 케이스), 승리 오버레이 없이 곧바로 "게임 오버" 오버레이만 뜨게 된다. 아래 버그 목록 참고(minor).

## 3. 다크모드

- 라이트 → 다크 토글 정상 동작, `data-theme` 속성 및 `localStorage.theme` 정상 반영.
- 타일 값별 색상 그라데이션(8~64 마젠타 계열, 128~512 청록 계열, 1024/2048 그라데이션+glow) 다크모드에서 스펙대로 잘 구분되어 렌더링됨(콘솔에서 `renderBoard`로 2~2048 전체 값 타일을 강제 렌더링해 육안 확인).
- **다크모드에서 값 2/4 타일 텍스트가 매우 흐릿하게 보이는 현상을 발견했으나, 원인은 별도의 색상 대비 문제가 아니라 아래 4번 버그(`#game-message` 오버레이 상시 노출)로 인한 반투명 블러가 보드 전체에 항상 덮여 있기 때문임을 확인**(오버레이를 강제로 `display:none` 처리하니 2/4 타일 텍스트가 선명하게 보임). 별도 버그로 기록하지 않고 4번 버그의 증상으로 통합.

## 4. 반응형/모바일 (375px)

- 뷰포트 375×812로 전환 후 확인: `document.documentElement.scrollWidth === window.innerWidth === 375` (가로 스크롤/오버플로 없음). 헤더 nav, hero, 스코어보드, 보드(`.game-board-wrap`) 모두 `min(92vw, 420px)` 규칙대로 뷰포트 안에 정확히 들어옴(우측 끝 `right: 359.2px` < 375px).
- 모바일 프리셋에서 스코어보드가 세로로 쌓이고(`.game-panel { flex-direction: column }`), 타일 폰트 크기가 축소되는 등 `@media (max-width: 640px)` 규칙이 정상 적용됨.
- 스크린샷 캡처 결과 화면 우측이 잘려 보이는 경우가 있었으나 위 DOM 수치로 실제 레이아웃엔 문제 없음을 재확인함(자동화 도구의 캡처 이슈로 판단).
- **다만 모바일의 핵심 조작 방식인 터치 스와이프 자체는 4번 버그로 인해 작동하지 않음**(아래 참고). 레이아웃 자체는 문제 없음.

## 5. 콘솔 에러

- `game.html`, `index.html`, `post.html` 로드 및 조작(방향키 이동, 테마 토글, 새 게임, 승리/게임오버 오버레이 강제 렌더, 페이지 이동) 전 과정에서 `read_console_messages` 확인 결과 에러/경고 없음 — 통과.

## 6. 기존 페이지와의 통합

- `index.html`, `post.html` 헤더의 "2048" 네비게이션 링크 클릭 시 `game.html`로 정상 이동 — 통과.
- `game.html`의 `site-title`("My Blog") 클릭 시 `index.html`로 정상 복귀 — 통과.
- 기능은 정상이나, "2048" 링크가 별도 스타일 없이 기본 `<a>` 태그 스타일(밑줄 + 액센트색 텍스트)로만 렌더링되어, 바로 옆의 원형 `#theme-toggle` 버튼과 시각적 톤이 다소 어긋나 보임(경미, 아래 버그 목록 참고).

## 7. 기존 기능 회귀 확인

- `index.html`: 글 목록(`post-list`) 정상 렌더, 카드 스타일/다크모드 정상.
- `post.html?slug=hello-world`: 마크다운 렌더(marked.js), 프론트매터(제목/날짜/태그), 코드블록/인용문 등 정상 렌더, 콘솔 에러 없음 — 회귀 없음.

---

## 발견한 버그 목록

### 1. [blocking] `#game-message` 오버레이가 `hidden` 속성에도 불구하고 항상 화면에 표시됨 → 모바일 터치 스와이프 완전 불가 + 보드 상시 블러 처리

- **증상**: 정상 플레이 중(`status: "playing"`)에도 `#game-message`가 `hidden` 속성이 설정된 상태에서 실제 `getComputedStyle(...).display`는 `"flex"`로 계산됨. 즉, 반투명 블러 레이어(`background: color-mix(... 82%, transparent)`, `backdrop-filter: blur(2px)`)가 게임 보드 위에 항상 덮여 있다.
- **재현 방법**:
  1. `game.html` 새로 로드.
  2. 콘솔에서 `getComputedStyle(document.getElementById('game-message')).display` 실행 → `"flex"` 반환(hidden 속성 `true`인데도).
  3. `document.getElementById('game-board').getBoundingClientRect()`로 보드 중심 좌표를 구해 `document.elementFromPoint(cx, cy)` 실행 → `#game-board`가 아니라 `#game-message`가 반환됨. 즉 실제 터치/클릭 히트테스트에서 `#game-message`가 보드보다 위에 있다.
  4. 이 상태로는 `js/game-input.js`의 `touchstart`/`touchmove`/`touchend` 리스너가 `#game-board`에 걸려 있어도, 실제 터치 이벤트는 항상 최상단 요소인 `#game-message`로 전달되므로 **스와이프 제스처가 보드에 전혀 도달하지 못해 모바일 터치 조작이 완전히 동작하지 않는다.**
  5. 부수 증상: 다크모드에서 값 2/4 타일 텍스트가 흐릿하게 보이는 현상도 이 상시 블러/틴트 레이어 때문(오버레이를 강제로 `display:none` 처리하면 타일 텍스트가 선명해짐).
- **원인 추정**: `css/game.css`의 `.game-message { display: flex; ... }` 규칙이 클래스 선택자로서, 브라우저 UA 스타일시트의 `[hidden] { display: none; }` 규칙과 명시도가 동일(0,1,0)하다. CSS 캐스케이드 규칙상 저자(author) 스타일시트가 UA 스타일시트보다 항상 우선하므로, `.game-message`에 `hidden` 속성을 설정해도 `display: none`이 적용되지 않고 `.game-message`의 `display: flex`가 그대로 이긴다.
- **영향**: 키보드 방향키 조작은 `document` 레벨 리스너라 영향받지 않아 데스크톱에서는 게임 진행 자체는 가능하지만, 스펙(section 4)에서 명시한 "모바일 터치 스와이프"가 사실상 완전히 죽어 있고, 보드 시각 품질(특히 다크모드 저값 타일 가독성)도 상시 저하되어 있다. 커밋 전 수정 필요.
- **참고 수정 방향(적용은 다음 단계)**: `.game-message[hidden] { display: none; }` 규칙 추가, 또는 `.game-message` 기본 표시를 클래스 토글(`.is-visible`)로 바꾸는 등 — 실제 수정은 이번 리뷰 범위 밖이라 여기서는 기록만 함.

### 2. [minor] 승리와 동시에 게임오버 조건이 겹치는 극단적 케이스에서 승리 오버레이가 뜨지 않음

- **증상**: `js/game.js`의 `computeStatus()`는 `isGameOver(currentBoard)`를 `hasWon(currentBoard)`보다 먼저 검사한다. 만약 2048 타일을 만드는 이동이 동시에 보드를 가득 채우고 더 이상 이동도 불가능하게 만드는 경우(이론상 가능하나 실제로는 드문 케이스), 사용자는 "2048 타일을 만들었습니다!" 축하 메시지를 보지 못하고 곧바로 "게임 오버" 메시지만 보게 된다.
- **재현 방법(정적 검증)**: `js/game.js:36-40`
  ```js
  function computeStatus(currentBoard) {
    if (isGameOver(currentBoard)) return "over";
    if (!winAcknowledged && hasWon(currentBoard)) return "won";
    return "playing";
  }
  ```
  순서상 `isGameOver`가 항상 우선한다.
- **영향**: 매우 드문 엣지 케이스이며 게임 진행 자체를 막지는 않으므로 minor로 분류. 다만 UX상 "2048을 만들었는데 축하 없이 게임오버만 뜨는" 경험은 아쉬울 수 있음.

### 3. [minor] 헤더의 "2048" 링크가 스타일링되지 않은 기본 링크로 렌더링됨

- **증상**: `index.html`/`post.html`/`game.html`의 `.site-nav` 안 `<a href="game.html">2048</a>`에 전용 클래스/스타일이 없어 `css/base.css`의 전역 `a` 스타일(밑줄 + accent 색상 텍스트)만 적용됨. 바로 옆의 원형 `#theme-toggle` 버튼과 시각적 톤이 다소 어긋나 보임(버튼형 UI 옆에 밑줄 텍스트 링크가 나란히 있는 모양).
- **영향**: 기능은 완전히 정상 동작. 순수 디자인 통일성 이슈로 minor.

---

## 결론

**아래 1번 blocking 이슈(모바일 터치 스와이프 완전 불가 + 보드 상시 블러)를 수정한 후 커밋 권장.** 2번, 3번은 minor이므로 필요 시 후속으로 처리해도 무방함.
