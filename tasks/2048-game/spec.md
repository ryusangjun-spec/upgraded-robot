# 스펙: 2048 게임 (Plan 단계 산출물)

방향키로 숫자 타일을 밀어서 합치는 2048 퍼즐 게임을 기존 `my-blog` 정적 사이트에 추가하기 위한 설계 문서.
프레임워크/빌드 도구 없이 순수 HTML/CSS/JS(ES 모듈)로 구현하며, 기존 디자인 시스템(`css/tokens.css`)을 재사용한다.

---

## 1. 게임 페이지 파일 구조 제안

기존 저장소는 루트에 `index.html`, `post.html`을 두고 `css/`, `js/`에 역할별로 잘게 쪼갠 파일을 두는 구조다(`js/frontmatter.js`, `js/manifest.js`, `js/post-loader.js`, `js/render-list.js`, `js/render-post.js`, `js/theme.js`). 이 컨벤션을 그대로 따른다.

```
game.html                # 새 독립 페이지 (index.html, post.html과 형제)
css/game.css             # 게임 전용 스타일 (tokens.css 등 기존 파일은 그대로 재사용)
js/game-state.js         # 순수 로직: 보드 상태, 이동/병합, 타일 생성, 종료 판정
js/game-render.js        # DOM 렌더링: 보드/타일/점수판 그리기
js/game-input.js         # 입력 처리: 키보드 방향키, 터치 스와이프 → 방향 이벤트로 변환
js/game-storage.js       # localStorage 최고 점수 read/write
js/game.js               # 엔트리 포인트. 위 모듈들을 조립하고 game.html에서 로드
```

`game.html`은 `index.html`/`post.html`과 동일하게 `<head>`에서 다크모드 초기화 인라인 스크립트(`localStorage.getItem("theme")` 기반)를 넣고, `css/tokens.css`, `css/base.css`, `css/layout.css`, `css/components.css`를 그대로 링크한 뒤 `css/game.css`를 추가로 링크한다. `<body>` 하단에서 `vendor/marked.min.js`는 필요 없으므로 제외하고, `js/theme.js`(테마 토글, 기존 그대로 재사용)와 `js/game.js`(`type="module"`)만 로드한다.

---

## 2. 게임 로직 설계 (`js/game-state.js`)

### 보드 상태 표현
- 4×4 이차원 배열. 빈 칸은 `0`, 채워진 칸은 타일 값(2, 4, 8 …)을 그대로 저장.
  ```js
  function createEmptyBoard() {
    return Array.from({ length: 4 }, () => Array(4).fill(0));
  }
  ```
- 게임 전체 상태는 `{ board, score, best, status }` 형태의 단순 객체로 관리한다. `status`는 `"playing" | "won" | "over"`.

### 타일 이동/병합 알고리즘
4방향(상하좌우)을 매번 따로 구현하지 않고, "왼쪽으로 밀기" 한 가지 로직만 만들고 보드를 회전시켜 재사용하는 표준 방식을 쓴다.

1. `rotateBoard(board, times)`: 보드를 90도씩 `times`번 회전(전치+행 반전 조합)해 방향을 좌측 이동 문제로 통일한다.
   - ↑ → 왼쪽 기준 좌표계로 1회 회전, ← → 회전 없음, ↓ → 3회 회전, → → 2회 회전 등 매핑표를 둔다.
2. `moveRowLeft(row)`: 한 행에 대해
   - 0이 아닌 값만 순서대로 추출(`filter`)
   - 왼쪽부터 인접한 두 값이 같으면 1회만 합치고(`value * 2`) 합쳐진 값을 결과 점수에 가산, 합쳐진 칸은 다시 병합 대상에서 제외(같은 턴에 3연속 병합 금지 — 2048 표준 규칙)
   - 부족한 길이는 뒤에 `0`으로 채워 길이 4 유지
   - 반환값: `{ row: number[], scoreGain: number, moved: boolean }`
3. `moveBoard(board, direction)`: `rotateBoard`로 방향 정규화 → 각 행에 `moveRowLeft` 적용 → 역회전으로 원래 방향 복원 → 전체 `moved` 여부와 `scoreGain` 합계를 함께 반환.
4. 이동 결과 `moved === false`(보드에 변화 없음)면 타일 생성도, 점수 갱신도 하지 않는다(2048의 "제자리 이동은 무효" 규칙).

### 새 타일 생성 규칙
- `spawnRandomTile(board)`: 값이 `0`인 칸들의 좌표 목록을 구해 그중 하나를 무작위로 선택.
- 생성 값은 90% 확률로 `2`, 10% 확률로 `4` (`Math.random() < 0.9 ? 2 : 4`).
- 유효한 이동(`moved === true`) 후에만 호출한다. 게임 시작 시에는 2개의 타일을 미리 생성해둔다.

### 게임 오버 / 승리 조건
- **승리**: 보드에 값 `2048` 타일이 하나라도 생기면 `status = "won"`으로 전환하고 오버레이를 띄우되, 표준 2048처럼 "계속하기" 버튼으로 게임을 이어갈 수 있게 한다(승리 판정은 최초 1회만 트리거).
- **게임 오버**: 다음 두 조건이 모두 참일 때 `status = "over"`.
  1. 빈 칸(`0`)이 하나도 없음
  2. 어떤 방향으로도 이동/병합이 불가능함 — `canMove(board)`에서 4방향에 대해 임시로 `moveBoard`를 시뮬레이션(또는 인접 셀 값 비교)해 하나라도 `moved === true`가 나오면 게임 계속.

---

## 3. UI/레이아웃 설계

### 페이지 구조 (`game.html`)
기존 `index.html`/`post.html`과 동일한 `site-header`(로고 + 테마 토글) + `container` 내 `main` + `site-footer` 뼈대를 재사용하고, `main` 내부에 게임 전용 마크업을 둔다.

```html
<main class="container game-page">
  <section class="hero">
    <p class="hero-tag">// 미니 게임</p>
    <h1 class="hero-heading">2048</h1>
  </section>

  <div class="game-panel">
    <div class="scoreboard">
      <div class="score-box">
        <span class="score-label">SCORE</span>
        <span id="score-value" class="score-value">0</span>
      </div>
      <div class="score-box">
        <span class="score-label">BEST</span>
        <span id="best-score-value" class="score-value">0</span>
      </div>
    </div>
    <button id="reset-button" class="btn-reset" type="button">새 게임</button>
  </div>

  <div id="game-board" class="game-board" role="grid" aria-label="2048 보드"></div>
  <p id="game-message" class="game-message" hidden></p>
</main>
```

### 스타일 (`css/game.css`), `css/tokens.css` 변수 재사용
- `.game-board`: `display: grid; grid-template-columns: repeat(4, 1fr); gap: var(--space-1);`, 배경은 `var(--color-bg-elevated)`, 테두리 `1px solid var(--color-border)`, `border-radius: var(--radius)`, `box-shadow: var(--shadow-card)` — `.post-card`와 동일한 카드 톤.
- `.tile`: 정사각형 셀(`aspect-ratio: 1 / 1`), `border-radius: var(--radius)`, 폰트는 `var(--font-mono)`(점수/코드에 쓰는 폰트와 통일), 값 없는 빈 칸은 `background: var(--color-code-bg)`.
- 타일 값별 색상은 `data-value` 속성 선택자로 구분:
  ```css
  .tile[data-value="2"], .tile[data-value="4"] { background: var(--color-code-bg); color: var(--color-fg); }
  .tile[data-value="8"], .tile[data-value="16"] { background: color-mix(in srgb, var(--color-accent-2) 25%, var(--color-bg-elevated)); color: var(--color-fg); }
  .tile[data-value="32"], .tile[data-value="64"] { background: color-mix(in srgb, var(--color-accent-2) 55%, var(--color-bg-elevated)); color: var(--color-bg); }
  .tile[data-value="128"], .tile[data-value="256"], .tile[data-value="512"] { background: color-mix(in srgb, var(--color-accent) 55%, var(--color-bg-elevated)); color: var(--color-bg); }
  .tile[data-value="1024"], .tile[data-value="2048"] { background: linear-gradient(135deg, var(--color-accent), var(--color-accent-2)); color: var(--color-bg); }
  [data-theme="dark"] .tile[data-value="1024"], [data-theme="dark"] .tile[data-value="2048"] { box-shadow: var(--shadow-glow); }
  ```
  (`color-mix`는 `.tag` 배경에서 이미 쓰고 있는 기법이라 그대로 재사용.)
- `.scoreboard .score-box`: `.post-card`와 같은 톤의 작은 카드 (`border`, `border-radius: var(--radius)`, `background: var(--color-bg-elevated)`), `.score-label`은 `.hero-tag`처럼 `font-mono`+`letter-spacing`+`uppercase`, `.score-value`는 `.hero-heading`급 큰 숫자.
- `.btn-reset`: `#theme-toggle`과 동일한 톤(테두리 `var(--color-border)`, hover 시 `var(--color-accent)` 테두리, 다크모드 hover 시 `var(--shadow-glow)`)으로 통일감 유지.
- `.game-message`(게임 오버/승리 안내)는 기존 `.notice` 클래스 스타일(점선 테두리, `color-mix` 불필요)을 그대로 재사용하거나 거의 동일하게 새로 정의.
- 모바일 대응: `layout.css`의 `@media (max-width: 640px)` 브레이크포인트를 그대로 따라 `game.css`에도 동일 쿼리로 타일 폰트 크기·보드 최대 너비(`min(92vw, 420px)` 등)를 조정.

---

## 4. 입력 처리 (`js/game-input.js`)

### 키보드
- `document.addEventListener("keydown", handler)`로 `ArrowUp/ArrowDown/ArrowLeft/ArrowRight`를 감지.
- 방향키는 페이지 스크롤을 유발하므로 매칭되는 키에서만 `event.preventDefault()` 호출.
- 매칭된 키를 `"up" | "down" | "left" | "right"` 방향 문자열로 변환해 콜백(`onMove(direction)`)으로 전달 — `game.js`가 이 콜백에서 `moveBoard` 호출 → 렌더 → 저장 순서로 처리.

### 모바일 터치 스와이프
외부 제스처 라이브러리 없이 순수 이벤트로 구현(바닐라 유지 원칙).
- `#game-board`에 `touchstart`/`touchend` 리스너를 건다(스크롤을 막기 위해 `touchmove`에서 보드 내부는 `preventDefault` 고려, 단 페이지 전체 스크롤을 해치지 않도록 보드 영역에서만 적용).
- `touchstart`에서 시작 좌표(`clientX`, `clientY`) 저장, `touchend`에서 종료 좌표와의 차이(`dx`, `dy`) 계산.
- 임계값(예: 24px) 이상 이동했고 `|dx| > |dy|`이면 좌우, 아니면 상하로 판정해 `"up"/"down"/"left"/"right"` 중 하나를 동일한 `onMove(direction)` 콜백으로 전달 — 키보드와 로직을 공유해 중복을 없앤다.

---

## 5. 점수판 상세 (`js/game-storage.js`, `js/game-state.js`)

### 현재 점수 계산 규칙
- 표준 2048 규칙: 두 타일이 합쳐질 때마다 새로 생긴 타일의 값을 점수에 더한다(예: 4+4 → 8 타일 생성 시 점수 +8).
- `moveBoard`가 반환하는 `scoreGain`을 매 이동마다 현재 점수에 누적한다. 리셋 시 0으로 초기화.

### 최고 점수 저장 여부
- **저장한다.** `js/theme.js`가 `localStorage.getItem("theme")`/`setItem("theme", next)` 패턴을 쓰는 것과 동일한 방식으로, 단순 문자열 키-값 하나만 사용한다.
- 키 이름: `"game2048BestScore"` (다른 localStorage 키와 충돌 방지를 위해 `theme`처럼 짧게 두지 않고 게임명을 접두어로 둠).
- `js/game-storage.js`:
  ```js
  const BEST_SCORE_KEY = "game2048BestScore";

  export function loadBestScore() {
    const raw = localStorage.getItem(BEST_SCORE_KEY);
    const value = Number(raw);
    return Number.isFinite(value) ? value : 0;
  }

  export function saveBestScoreIfHigher(score) {
    const best = loadBestScore();
    if (score > best) {
      localStorage.setItem(BEST_SCORE_KEY, String(score));
      return score;
    }
    return best;
  }
  ```
- 페이지 로드 시 `loadBestScore()`로 `#best-score-value`를 채우고, 매 이동 후 `saveBestScoreIfHigher(현재점수)`를 호출해 갱신한다. 리셋 버튼을 눌러도 최고 점수는 초기화하지 않는다(현재 점수만 리셋).

---

## 6. 기존 블로그와의 통합 방식

- **독립 페이지로 둔다.** `index.html`/`post.html`과 형제 위치인 루트의 `game.html`로 만든다(별도 하위 폴더 불필요, 기존 파일들이 모두 루트 평면 구조이므로 일관성 유지).
- **헤더 네비게이션에 링크를 추가한다.** `index.html`과 `post.html`의 `<nav class="site-nav">` 안, `#theme-toggle` 버튼 앞(또는 뒤)에 `<a href="game.html">2048</a>` 형태의 링크를 넣어 어디서든 접근 가능하게 한다. 반대로 `game.html`의 `site-header`에도 `site-title`(→ `index.html`)이 이미 있어 블로그로 돌아가는 동선은 자연스럽게 확보된다.
  - 단, 이번 Plan 단계에서는 `spec.md` 한 파일만 작성하는 것이 범위이므로 `index.html`/`post.html` 수정은 **Work 단계**에서 진행하도록 여기서는 제안만 남긴다.
- **기존 디자인 시스템을 100% 재사용한다.** `css/tokens.css`(색상/간격/폰트/그림자 토큰), `css/base.css`(전역 리셋, 타이포그래피), `css/layout.css`(`.container`, `.site-header`, `.site-footer`, 반응형 브레이크포인트)를 그대로 링크하고, 게임 고유 컴포넌트(`.game-board`, `.tile`, `.scoreboard`, `.btn-reset`)만 새 파일 `css/game.css`에 추가한다. 다크모드는 `[data-theme="dark"]` 선택자 규칙을 그대로 따르며, `game.html`도 다른 페이지와 동일한 테마 초기화 인라인 스크립트 + `js/theme.js`를 사용해 시스템 설정 감지·수동 토글을 동일하게 지원한다.

---

## 7. Work 단계 작업 분할 제안

**2개의 서브에이전트(또는 순차 트랙)로 나누는 것을 제안한다: (A) 게임 로직, (B) UI/입력/통합.**

근거:
1. **화면은 1개**지만 다루는 관심사가 뚜렷이 둘로 나뉜다 — ① DOM/CSS와 무관한 순수 함수 로직(`js/game-state.js`: 보드 이동/병합/타일 생성/종료 판정)과 ② DOM 렌더링·이벤트·페이지 통합(`js/game-render.js`, `js/game-input.js`, `js/game-storage.js`, `js/game.js`, `game.html`, `css/game.css`, 기존 헤더 링크 추가). 이 저장소가 이미 `js/frontmatter.js` ↔ `js/render-post.js`처럼 "파싱/로직"과 "렌더링"을 별도 파일로 분리해온 관례와 일치한다.
2. **로직(A)은 입출력이 board 배열 하나로 명확히 정의**되어 있어(섹션 2), UI 작업(B)이 최종 구현을 기다리지 않고 이 스펙에 적힌 함수 시그니처(`moveBoard(board, direction)`, `spawnRandomTile(board)`, `createEmptyBoard()` 등)만 보고 병행해서 목(mock) 데이터로 렌더링·입력 처리를 먼저 만들 수 있다. 즉 인터페이스가 이미 이 문서로 고정되어 있어 두 트랙이 서로 블로킹하지 않는다.
3. **검증 방식이 다르다**: 로직(A)은 콘솔/간단한 스크립트로 병합 규칙·게임오버 판정 같은 엣지 케이스를 집중적으로 검증해야 하는 반면, UI(B)는 브라우저 렌더링·다크모드·모바일 반응형·터치 제스처를 실제로 눈으로 확인해야 한다. 검증 성격이 달라 한 에이전트가 문맥 전환 없이 순서대로 처리하는 것보다 나누는 편이 낫다.
4. 다만 전체 파일 수(6개 내외)와 예상 코드량이 크지 않으므로, 굳이 나누지 않고 한 에이전트가 A → B 순서로 순차 진행해도 무리는 없다. 이 경우에도 반드시 A(로직)를 먼저 완성/검증한 뒤 B(UI)를 붙이는 순서를 지켜야 재작업을 줄일 수 있다.
