# 스펙: 픽셀 아트 에디터 (Plan 단계 산출물)

16×16 격자에 클릭/드래그로 도트를 찍어 그림을 그리고, 완성된 그림을 PNG 파일로 다운로드할 수 있는 미니 툴을 기존 `my-blog` 정적 사이트에 추가하기 위한 설계 문서.
프레임워크/빌드 도구 없이 순수 HTML/CSS/JS(ES 모듈)로 구현하며, 직전에 추가된 `game.html`(2048) 선례의 파일 구조·디자인 시스템 재사용 방식을 그대로 따른다. (`tasks/2048-game/spec.md` 참고)

---

## 1. 페이지 파일 구조 제안

저장소는 루트에 `index.html`, `post.html`, `game.html`을 형제로 두고 `css/`, `js/`에 역할별 파일을 잘게 쪼개는 컨벤션을 쓴다(`js/game-state.js` / `js/game-render.js` / `js/game-input.js` / `js/game-storage.js` / `js/game.js` 분리 패턴). 픽셀 아트 에디터도 **동일한 컨벤션**을 따른다.

```
pixel.html                # 새 독립 페이지 (index.html, post.html, game.html과 형제)
css/pixel.css             # 에디터 전용 스타일 (tokens.css 등 기존 파일은 그대로 재사용)
js/pixel-state.js         # 순수 로직: 16x16 grid 상태, 팔레트 상수, setPixel/clearGrid
js/pixel-render.js        # DOM 렌더링: 격자 셀, 팔레트 스와치, 현재 색상 미리보기 그리기
js/pixel-input.js         # 입력 처리: 마우스 클릭+드래그, 터치 드래그 → onPaint(row, col) 콜백
js/pixel-export.js        # PNG 변환/다운로드: 오프스크린 canvas 생성, dataURL, <a download> 트리거
js/pixel.js               # 엔트리 포인트. 위 모듈들을 조립하고 pixel.html에서 로드
```

`js/game-storage.js`에 대응하는 "저장" 관심사가 2048에서는 localStorage(최고 점수)였다면, 이 기능에서는 **PNG 파일로의 변환/다운로드**이므로 역할이 다르다. 그래서 `pixel-storage.js`가 아니라 `pixel-export.js`라는 이름을 쓴다(이 기능은 localStorage에 그림을 영속시키는 요구사항이 없으므로 별도 storage 모듈은 만들지 않는다 — 필요해지면 Work 단계 이후 별도 과제로 다룬다).

`pixel.html`은 `game.html`과 동일하게 `<head>`에 다크모드 초기화 인라인 스크립트를 넣고, `css/tokens.css` → `css/base.css` → `css/layout.css` → `css/components.css` → `css/pixel.css` 순으로 링크한다. `vendor/marked.min.js`는 필요 없으므로 제외하고, `<body>` 하단에서 `js/theme.js`(테마 토글, 기존 그대로 재사용)와 `js/pixel.js`(`type="module"`)만 로드한다. `css/game.css`는 링크하지 않는다 — 필요한 버튼 스타일은 `css/pixel.css`에 동일한 톤으로 다시 정의한다(아래 4절 참고, 페이지별 CSS 파일을 서로 참조하지 않는 기존 관례 유지).

---

## 2. 격자/드로잉 설계 (`js/pixel-state.js`, `js/pixel-input.js`)

### DOM div 그리드로 결정 (canvas를 주 드로잉 표면으로 쓰지 않음)

- **근거**: `game.html`의 `#game-board`가 이미 CSS Grid 기반 16개 `div.tile`로 구현되어 있고(`js/game-render.js`), 이 저장소는 지금까지 "그리기 화면"에 `<canvas>`를 쓴 적이 없다. 16×16=256개 셀 정도는 DOM으로도 성능 문제가 없고, 각 셀을 `dataset.row`/`dataset.col`로 바로 주소 지정할 수 있어 클릭/드래그 히트테스트가 canvas 좌표→셀 인덱스 변환보다 단순하다.
- **PNG로 내보낼 때만** 오프스크린 `<canvas>`를 별도로 만들어 사용한다(5절). 즉 "그리는 화면"과 "내보내기용 canvas"를 분리한다.

### 상태 표현 (`js/pixel-state.js`)

2048의 `board`(숫자 2차원 배열) 대신, 각 칸에 **색상 문자열 또는 `null`**(빈 칸/지우개 상태)을 담는 16×16 배열을 쓴다. 2048과 동일하게 원본을 변경하지 않고 새 배열을 반환하는 불변 업데이트 패턴을 따른다.

```js
export const GRID_SIZE = 16;

export function createEmptyGrid() {
  return Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(null));
}

/**
 * (row, col) 칸을 color로 칠한 새 grid를 반환한다. color가 null이면 지우개(빈 칸)로 처리.
 * 범위를 벗어난 좌표는 무시하고 원본과 값이 같은 새 배열을 반환한다.
 */
export function setPixel(grid, row, col, color) {
  const next = grid.map((r) => r.slice());
  if (row < 0 || row >= GRID_SIZE || col < 0 || col >= GRID_SIZE) return next;
  next[row][col] = color;
  return next;
}

export function clearGrid() {
  return createEmptyGrid();
}
```

### 팔레트 색상 상수도 같은 파일에 둔다 (3절에서 사용)

```js
export const PALETTE_COLORS = [
  "#000000", "#ffffff", "#ff3b30", "#ff9500",
  "#ffcc00", "#34c759", "#00c7be", "#007aff",
  "#5856d6", "#af52de", "#ff2d55", "#a2845e",
  "#8e8e93", "#c7c7cc", "#5c2d91", "#004d40",
];
```

고정 16색 프리셋(iOS 시스템 팔레트류의 흔한 조합)이며, 다크모드 여부와 무관하게 **항상 동일한 값**을 쓴다 — 그림 데이터는 사용자 콘텐츠이므로 `css/tokens.css`의 테마 변수(`--color-accent` 등)에 연동시키지 않는다(테마를 토글해도 그려둔 그림 색이 바뀌면 안 됨).

### 클릭 + 드래그로 연속 칠하기 (`js/pixel-input.js`)

`pointerdown`이 아니라 **`mousedown`/`mousemove`/`mouseup`을 그리드 컨테이너(및 `window`)에 위임**해서 처리한다. `pointerdown`은 브라우저가 자동으로 포인터 캡처를 걸어 이후 `pointerover`가 원래 눌렀던 엘리먼트에서만 발생할 수 있어, 드래그로 다른 칸에 진입했는지 판단하기가 번거롭기 때문이다. `mousemove`는 캡처가 없어 `event.target`이 실제 마우스 아래 엘리먼트를 그대로 가리킨다.

```js
export function initMouseInput(gridEl, onPaint) {
  let isPainting = false;

  function paintFromEvent(event) {
    const cell = event.target.closest?.(".pixel-cell");
    if (!cell) return;
    onPaint(Number(cell.dataset.row), Number(cell.dataset.col));
  }

  gridEl.addEventListener("mousedown", (event) => {
    isPainting = true;
    paintFromEvent(event);
  });
  gridEl.addEventListener("mousemove", (event) => {
    if (isPainting) paintFromEvent(event);
  });
  // mouseup은 grid 밖에서 버튼을 뗄 수도 있으므로 window에 건다.
  window.addEventListener("mouseup", () => {
    isPainting = false;
  });
}
```

- 이벤트를 256개 셀 각각이 아니라 `#pixel-grid` 컨테이너 하나에 위임(event delegation)해 리스너 수를 줄인다(`event.target.closest(".pixel-cell")`로 실제 칸 판별) — `js/game-input.js`가 `#game-board` 하나에만 리스너를 다는 것과 같은 절약 방식.
- 같은 칸에 드래그로 여러 번 진입해도 `onPaint`가 매번 같은 색을 다시 쓰는 것뿐이라 멱등이며 문제 없다.

### 지우개 기능 필요 — 별도 "도구 모드"로 구현

지우개는 팔레트의 17번째 "색상"이 아니라 **현재 도구(tool) 상태**로 둔다: `pixel.js`가 `currentColor`(문자열) 외에 `activeTool: "brush" | "eraser"`를 함께 관리하고, `eraser` 모드에서는 `onPaint(row, col)`이 항상 `setPixel(grid, row, col, null)`을 호출한다. 지우개 버튼을 누르면 브러시 팔레트 선택은 유지한 채 도구만 전환되고(마지막으로 고른 색은 잊히지 않음), 색상 스와치나 커스텀 컬러 피커를 다시 고르면 자동으로 `activeTool: "brush"`로 복귀한다.

---

## 3. 색상 팔레트 설계

### 고정 프리셋 + 커스텀 컬러 피커 둘 다 제공

- **고정 프리셋**: 위 2절의 `PALETTE_COLORS`(16색)를 `#palette` 컨테이너에 스와치 버튼으로 렌더링(`js/pixel-render.js`의 `renderPalette`).
- **커스텀 컬러 피커**: 네이티브 `<input type="color">`를 사이드바에 하나 둔다. 외부 컬러피커 라이브러리 없이 브라우저 기본 UI를 그대로 쓰는 방식이라 "바닐라 유지" 원칙에 맞고, 임의의 색을 프리셋 없이 선택 가능하게 한다.
  ```html
  <input id="custom-color-picker" type="color" value="#000000" aria-label="커스텀 색상 선택">
  ```
  `input` 이벤트로 `currentColor`를 갱신하고 `activeTool`을 `"brush"`로 되돌린다.

### 현재 선택된 색상 표시 방식

두 가지 시각적 표시를 함께 쓴다.

1. **선택된 프리셋 스와치 강조**: 클릭된 스와치에 `.is-selected` 클래스를 토글해 `outline: 2px solid var(--color-accent)`로 테두리를 준다(다크모드에서는 `var(--shadow-glow)` 추가) — `.score-box`처럼 강조 톤을 accent 컬러로 통일.
2. **현재 색상 미리보기 박스**: 사이드바 상단에 `#current-color-swatch`라는 작은 정사각형을 두고 `currentColor`가 바뀔 때마다 `style.backgroundColor`를 갱신한다. 커스텀 피커로 고른 임의의 색(프리셋에 없는 색)도 이 미리보기로 확인 가능 — 프리셋 스와치만으로는 표현이 안 되는 경우를 보완.

```js
export function renderPalette(paletteEl, colors, currentColor) {
  paletteEl.innerHTML = "";
  for (const color of colors) {
    const swatch = document.createElement("button");
    swatch.type = "button";
    swatch.className = "palette-swatch";
    swatch.style.backgroundColor = color;
    swatch.dataset.color = color;
    if (color === currentColor) swatch.classList.add("is-selected");
    swatch.setAttribute("aria-label", `색상 ${color}`);
    paletteEl.appendChild(swatch);
  }
}
```

---

## 4. UI/레이아웃 설계

### 페이지 구조 (`pixel.html`)

`game.html`과 동일하게 `site-header`(로고 + nav + 테마 토글) + `container` 내 `main` + `site-footer` 뼈대를 재사용한다.

```html
<main class="container pixel-page">
  <section class="hero">
    <p class="hero-tag">// 미니 툴</p>
    <h1 class="hero-heading">픽셀 아트 에디터</h1>
  </section>

  <div class="pixel-workspace">
    <div class="pixel-grid-wrap">
      <div id="pixel-grid" class="pixel-grid" role="grid" aria-label="16x16 픽셀 캔버스"></div>
    </div>

    <aside class="pixel-sidebar">
      <div class="current-color-box">
        <span class="score-label">현재 색상</span>
        <div id="current-color-swatch" class="current-color-swatch"></div>
        <input id="custom-color-picker" type="color" value="#000000" aria-label="커스텀 색상 선택">
      </div>

      <div id="palette" class="palette" role="listbox" aria-label="색상 팔레트"></div>

      <div class="pixel-tools">
        <button id="eraser-button" class="btn" type="button">지우개</button>
        <button id="clear-button" class="btn" type="button">전체 지우기</button>
        <button id="save-button" class="btn" type="button">PNG로 저장</button>
      </div>
    </aside>
  </div>

  <p class="pixel-help">클릭하거나 드래그해서 칠하세요. 모바일에서는 손가락으로 그릴 수 있어요.</p>
</main>
```

`score-label` 클래스는 `css/game.css`에 있는 클래스를 그대로 재사용하는 게 아니라(페이지 간 CSS 파일을 서로 import하지 않는 관례), **동일한 시각 규칙을 `css/pixel.css`에 새로 정의**한다(letter-spacing/uppercase/`font-mono`+`--color-accent-2` 톤).

### 스타일 (`css/pixel.css`), `css/tokens.css` 변수 재사용

- **레이아웃**: `.pixel-workspace { display:flex; gap: var(--space-3); align-items:flex-start; }` — 데스크톱은 격자(왼쪽, `flex: 1 1 auto`)와 사이드바(오른쪽, 고정폭 `flex: 0 0 220px`)를 가로 배치.
- `.pixel-grid`: `display:grid; grid-template-columns:repeat(16,1fr); grid-template-rows:repeat(16,1fr); gap:1px; background:var(--color-border); border:1px solid var(--color-border); border-radius:var(--radius); overflow:hidden; aspect-ratio:1/1; width:100%; max-width:min(92vw, 480px); touch-action:none;` — 셀 사이 1px 간격을 `--color-border` 배경으로 채워 격자선처럼 보이게 하는 기법(`gap` + 컨테이너 배경색), `.game-board`와 같은 카드 톤(`border`, `border-radius`, `box-shadow: var(--shadow-card)`)을 유지.
- `.pixel-cell`: `aspect-ratio:1/1; background:var(--color-bg-elevated); cursor:pointer;` — 2048의 `data-value` 유한 색상 매핑과 달리, 사용자가 임의의 색을 고를 수 있으므로 CSS 클래스 대신 **JS에서 `cell.style.backgroundColor`를 직접 지정**한다(팔레트가 고정 몇 가지 값이 아니라 컬러피커로 무한하기 때문에 클래스 매핑 방식은 맞지 않음).
- 빈 칸(색이 `null`)은 흰색으로 칠한 칸과 헷갈리지 않도록 **체커보드 패턴**을 준다: `.pixel-cell[data-empty="true"] { background-image: linear-gradient(45deg, var(--color-border) 25%, transparent 25%, transparent 75%, var(--color-border) 75%), linear-gradient(45deg, var(--color-border) 25%, transparent 25%, transparent 75%, var(--color-border) 75%); background-size: 8px 8px; background-position: 0 0, 4px 4px; }` — 이미지 편집 도구의 "투명" 표시 관례를 재사용, 실제로도 PNG로 저장할 때 이 칸들은 투명하게 나간다(5절).
- `.palette`: `display:flex; flex-wrap:wrap; gap: var(--space-1);`. `.palette-swatch`: `width:1.75rem; height:1.75rem; border-radius:6px; border:2px solid transparent; cursor:pointer;` `.palette-swatch.is-selected { border-color: var(--color-accent); }` `[data-theme="dark"] .palette-swatch.is-selected { box-shadow: var(--shadow-glow); }`.
- `.current-color-box`: `.score-box`와 동일한 톤(`border`, `border-radius: var(--radius)`, `background: var(--color-bg-elevated)`, `box-shadow: var(--shadow-card)`, 내부 padding `var(--space-2)`, 텍스트 중앙 정렬). `#current-color-swatch`는 `width:100%; height:2.5rem; border-radius: var(--radius); border:1px solid var(--color-border);`.
- `.btn`(지우개/전체 지우기/PNG로 저장 공용): `css/game.css`의 `.btn-reset`과 **동일한 시각 규칙**을 `css/pixel.css`에 다시 정의 — `padding:0.5em 1em; border:1px solid var(--color-border); border-radius:var(--radius); background:var(--color-bg-elevated); color:var(--color-fg); font-family:var(--font-mono); font-size:0.9rem; cursor:pointer;` hover 시 `border-color:var(--color-accent)`, 다크모드 hover 시 `box-shadow:var(--shadow-glow)`. `#eraser-button.is-active`는 같은 강조 스타일(`border-color:var(--color-accent); color:var(--color-accent);`)을 상시 적용해 켜져 있음을 표시.
- 모바일 대응(`@media (max-width: 640px)`, `layout.css`와 동일 브레이크포인트): `.pixel-workspace { flex-direction: column; }`, `.pixel-sidebar { width:100%; }`, `.pixel-tools { display:flex; flex-wrap:wrap; gap: var(--space-1); }` 버튼들이 한 줄에 안 들어가면 줄바꿈.

---

## 5. PNG 저장 기능 설계 (`js/pixel-export.js`)

### 오프스크린 canvas에 각 픽셀을 정사각형으로 확대해서 그린다

16×16 그대로 저장하면 이미지가 너무 작아 실용성이 없으므로 **배율(scale)을 곱해 확대**한다. 기본 배율은 **20배**(16×20 = 320×320px 정사각형 PNG) — 그림판/도트 에디터류에서 흔한 크기이며 SNS 아이콘 등으로 바로 쓰기 적당한 해상도.

```js
const DEFAULT_SCALE = 20;

/**
 * grid(16x16, 색상 문자열 또는 null)를 받아 확대된 PNG의 data URL을 반환한다.
 * 빈 칸(null)은 칠하지 않고 그대로 두어 투명 배경(alpha channel)으로 남긴다.
 */
export function createPngDataUrl(grid, scale = DEFAULT_SCALE) {
  const size = grid.length;
  const canvas = document.createElement("canvas"); // DOM에 삽입하지 않는 오프스크린 canvas
  canvas.width = size * scale;
  canvas.height = size * scale;

  const ctx = canvas.getContext("2d");
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      const color = grid[row][col];
      if (!color) continue; // null이면 그리지 않음 → 투명하게 남음
      ctx.fillStyle = color;
      ctx.fillRect(col * scale, row * scale, scale, scale);
    }
  }

  return canvas.toDataURL("image/png");
}
```

- `canvas.toDataURL("image/png")`을 쓴다(`toBlob`이 아님). 320×320 정도의 작은 이미지라 동기 방식으로도 충분히 빠르고, `toBlob`의 콜백/Promise 처리 없이 바로 문자열을 반환받아 `<a href>`에 꽂을 수 있어 코드가 단순해진다.
- `ctx.fillRect`를 호출하지 않은 칸은 canvas의 기본 투명 배경이 그대로 유지되므로, 별도 알파 처리 없이 "빈 칸 = 투명 PNG"가 자연스럽게 구현된다.

### 파일명 규칙

```js
export function buildFileName(date = new Date()) {
  const pad = (n) => String(n).padStart(2, "0");
  const stamp =
    `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}` +
    `${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`;
  return `pixel-art-${stamp}.png`;
}
```

예: `pixel-art-20260815143012.png`. 매번 겹치지 않도록 초 단위까지 포함한다(`game2048BestScore`처럼 고정 키가 아니라 매 저장마다 새 값이 필요하므로 타임스탬프 접미사가 적합).

### 다운로드 트리거: `<a download>`

```js
export function downloadDataUrl(dataUrl, filename) {
  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link); // 일부 브라우저 호환성을 위해 잠깐 DOM에 붙였다 제거
  link.click();
  link.remove();
}
```

`js/pixel.js`의 저장 버튼 핸들러는 `downloadDataUrl(createPngDataUrl(grid), buildFileName())` 한 줄로 조립한다. 외부 라이브러리(FileSaver 등) 없이 표준 API만으로 구현 가능해 "바닐라 유지" 원칙에 맞는다.

---

## 6. 입력 처리 (`js/pixel-input.js`)

### 마우스 (클릭 + 드래그)

2절에서 설계한 `mousedown`(칠하기 시작) → `mousemove`(누른 채로 이동하며 연속 칠하기) → `mouseup`(칠하기 종료, `window`에 리스너를 둬 그리드 밖에서 버튼을 떼도 확실히 종료) 조합을 그대로 쓴다.

### 모바일 터치 지원 — 방식이 2048과 다름

2048의 터치 처리(`js/game-input.js`)는 **스와이프 제스처 인식**(시작점·끝점의 방향만 판별)이라 `touchstart`/`touchend` 두 시점만 보면 충분했다. 이 기능은 **드래그 경로 전체를 따라 실시간으로 칠해야** 하므로 `touchmove`마다 현재 손가락 아래의 셀을 계속 찾아야 한다는 차이가 있다.

- 터치 이벤트는 `touchstart`에서 터치를 시작한 엘리먼트가 이후 `touchmove`/`touchend`에서도 `event.target`으로 고정되어 버리므로(마우스와 달리 캡처됨), `event.target`을 그대로 쓰면 안 되고 **`document.elementFromPoint(touch.clientX, touch.clientY)`로 손가락 아래 실제 엘리먼트를 매번 다시 조회**해야 한다.

```js
export function initTouchInput(gridEl, onPaint) {
  function paintAtPoint(x, y) {
    const el = document.elementFromPoint(x, y);
    const cell = el?.closest?.(".pixel-cell");
    if (!cell) return;
    onPaint(Number(cell.dataset.row), Number(cell.dataset.col));
  }

  gridEl.addEventListener(
    "touchstart",
    (event) => {
      const touch = event.touches[0];
      if (touch) paintAtPoint(touch.clientX, touch.clientY);
    },
    { passive: true }
  );

  gridEl.addEventListener(
    "touchmove",
    (event) => {
      event.preventDefault(); // 그리드 위에서 손가락 이동 시 페이지 스크롤 방지 (game-board와 동일한 접근)
      const touch = event.touches[0];
      if (touch) paintAtPoint(touch.clientX, touch.clientY);
    },
    { passive: false }
  );
}
```

- `.pixel-grid`에 `touch-action: none`을 CSS로 지정해(4절) 브라우저 기본 스크롤/줌 제스처와 충돌하지 않게 한다 — `.game-board`가 이미 쓰는 방식.
- `initInput(gridEl, onPaint)` 하나로 마우스/터치 초기화를 함께 묶어 `pixel.js`에 노출한다(`initInput`이 내부적으로 `initMouseInput` + `initTouchInput` 호출) — `js/game-input.js`의 `initInput` 패턴과 동일한 조립 방식.

---

## 7. 기존 블로그와의 통합 방식

- **독립 페이지로 둔다.** `index.html`/`post.html`/`game.html`과 형제 위치인 루트의 `pixel.html`로 만든다(하위 폴더 없이 평면 구조 유지).
- **헤더 네비게이션에 링크를 추가한다.** `index.html`, `post.html`, `game.html` 세 파일의 `<nav class="site-nav">` 안, 기존 `<a href="game.html">2048</a>` 링크 **바로 뒤**에 `<a href="pixel.html">픽셀 아트</a>`를 추가한다(테마 토글 버튼 앞). 세 페이지 모두에 같은 자리에 넣어야 어느 페이지에서도 접근 가능하다.
  - `game.html`도 site-header에 `site-title`(→ `index.html`)이 이미 있어, `pixel.html`에도 동일하게 두면 블로그로 돌아가는 동선이 자연스럽게 확보된다.
  - 단, 이번 Plan 단계에서는 `spec.md` 한 파일만 작성하는 것이 범위이므로 `index.html`/`post.html`/`game.html` 수정은 **Work 단계**에서 진행하도록 여기서는 제안만 남긴다.
- **기존 디자인 시스템을 100% 재사용한다.** `css/tokens.css`(색상/간격/폰트/그림자 토큰), `css/base.css`, `css/layout.css`(`.container`, `.site-header`, `.site-footer`, 반응형 브레이크포인트)를 그대로 링크하고, 에디터 고유 컴포넌트(`.pixel-grid`, `.pixel-cell`, `.palette`, `.current-color-box`, `.btn`)만 새 파일 `css/pixel.css`에 추가한다. 다크모드는 `[data-theme="dark"]` 선택자 규칙을 그대로 따르고, `pixel.html`도 다른 페이지와 동일한 테마 초기화 인라인 스크립트 + `js/theme.js`를 사용한다. 단, **팔레트 색상 자체(`PALETTE_COLORS`)는 테마와 무관하게 고정값**으로 둔다(2절 참고 — 그림 데이터가 테마 전환에 영향받으면 안 됨).

---

## 8. Work 단계 작업 분할 제안

**기본적으로 한 에이전트가 순차로 진행하는 것을 제안하고, 병렬화가 필요하면 2048과 같은 기준으로 2트랙 분리도 가능하다고 덧붙인다.**

근거:
1. **전체 규모가 2048보다 작다.** 파일 수는 비슷하지만(약 6개), 2048은 회전+병합 알고리즘(`rotateBoard`, `moveRowLeft`, 승리/게임오버 판정)처럼 순수 로직 자체의 복잡도가 있었던 반면, 이 기능의 로직(`js/pixel-state.js`)은 `setPixel`/`clearGrid` 두 함수가 전부일 정도로 단순하다. 로직 트랙(A)만 따로 떼어 검증할 만큼 무게가 크지 않다.
2. **화면도 1개뿐이고, 상태-렌더-입력-내보내기가 서로 강하게 얽혀 있다.** 격자 상태 하나(`grid`)를 그리기(마우스/터치)·렌더링(셀 배경색)·내보내기(canvas)가 모두 직접 참조하므로, 별도 에이전트로 나눠도 인터페이스 설계(함수 시그니처)에 들이는 조율 비용이 실제 구현 비용과 비슷해질 수 있다. 2048처럼 "로직만 먼저 확정하고 UI가 목업으로 병행 가능"한 만큼 두 관심사가 뚜렷이 분리되지 않는다.
3. **다만 병렬화가 필요하다면** 2048과 동일한 기준으로 다음처럼 나눌 수 있다: **(A) 그리기 코어** — `js/pixel-state.js` + `js/pixel-render.js`(격자 렌더) + `js/pixel-input.js`(마우스/터치), **(B) 팔레트·도구·내보내기·통합** — 팔레트 렌더링, 지우개/전체 지우기 버튼, `js/pixel-export.js`(PNG 변환), `pixel.html`/`css/pixel.css` 마크업, 헤더 nav 링크 추가. 이 스펙의 3절 `setPixel(grid, row, col, color)` / `createPngDataUrl(grid, scale)` 시그니처가 이미 고정되어 있으므로 두 트랙이 이 인터페이스만 보고 병행할 수 있다.
4. 어느 쪽을 택하든 **그리기 코어(격자 상태 + 클릭/드래그)를 가장 먼저 완성해 브라우저에서 눈으로 확인**한 뒤 팔레트/지우개/PNG 저장을 붙이는 순서를 지킨다 — PNG 내보내기는 격자에 실제로 칠해진 데이터가 있어야 검증할 수 있기 때문이다.
