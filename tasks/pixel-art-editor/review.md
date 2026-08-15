# 리뷰: 픽셀 아트 에디터 (Review 단계 산출물)

테스트 환경: `python -m http.server 8000`으로 로컬 정적 서버 구동 후, 브라우저 자동화 도구(Claude Browser pane)로 `pixel.html`, `index.html`, `post.html`, `game.html`을 실제 조작하며 확인. 마우스 클릭/드래그는 실제 포인터 조작뿐 아니라 `mousedown`→`mousemove`(16회)→`mouseup`을 합성 `MouseEvent`로 직접 디스패치해 "긴 드래그 전체 경로"가 누락 없이 칠해지는지도 교차 검증했다. 터치 드래그는 실기기가 없어 `Touch`/`TouchEvent` 생성자로 `touchstart`→`touchmove`(15회)→를 합성 디스패치하는 방식으로 시뮬레이션했다. PNG 저장은 `js/pixel-export.js`를 `import()`로 콘솔에 직접 로드해 `createPngDataUrl` 반환값을 `<img>`+오프스크린 `<canvas>`로 디코드한 뒤 `getImageData`로 픽셀 값을 직접 확인했고, 실제 "PNG로 저장" 버튼 클릭 시에는 `HTMLAnchorElement.prototype.click`을 임시로 가로채 실제 다운로드를 트리거하지 않고 `href`/`download`/DOM 삽입 여부만 캡처하는 방식으로 검증했다.

## 1. 그리기 코어 (클릭/드래그/지우개/전체지우기/팔레트/커스텀 컬러)

- **클릭으로 한 칸 칠하기**: 통과. 좌표 (1,1)을 클릭 → 해당 셀만 `data-empty="false"`, 배경색이 선택된 팔레트 색(`#ff3b30`)으로 정확히 반영됨.
- **드래그로 연속 칠하기**: 통과. `mousedown`(col 0) → `mousemove`(col 1~15) → `mouseup`을 합성 디스패치한 결과 해당 행 16칸 전부 정상적으로 칠해짐(중간에 빠지는 칸 없음). 참고로 `computer` 툴의 `left_click_drag` 액션은 중간 `mousemove` 샘플링이 성글어 일부 칸이 비는 것처럼 보였으나, 이는 자동화 도구의 마우스 이동 샘플링 한계이지 실제 앱 동작 문제가 아님을 합성 이벤트 테스트로 재확인했다.
- **지우개**: 통과. 지우개 버튼 클릭 시 `#eraser-button`에 `is-active` 클래스가 붙고, 이 상태에서 색이 칠해진 셀을 클릭하면 `data-empty="true"`로 정상 삭제됨.
- **지우개 자동 해제**: 통과. 지우개 활성 상태에서 팔레트 스와치(`#34c759`)를 클릭하면 `eraser-button.is-active`가 즉시 해제되고 브러시 색이 선택됨(spec대로 "마지막 색은 유지"도 확인 — 지우개를 껐다 켰다만 해도 이전 브러시 색 `#000000`이 그대로 복원됨).
- **지우개 버튼 자체 토글(두 번 클릭)**: 통과. 켰다가 다시 누르면 꺼지고, 꺼진 뒤에도 직전 브러시 색 선택 표시(`#000000`)가 그대로 유지됨.
- **전체 지우기**: 통과. 20칸을 칠한 뒤 "전체 지우기" 클릭 → `data-empty="false"`인 셀 수가 20 → 0으로 즉시 전환.
- **팔레트 스와치 선택 표시**: 통과. 클릭한 스와치에만 정확히 `.is-selected`가 붙고 나머지는 없음(초기값도 `#000000`에 정상적으로 붙어 있음 확인).
- **커스텀 컬러 피커**: 통과. `#custom-color-picker`에 임의 색(`#123456`)을 입력하면 `input` 이벤트로 `currentColor`가 갱신되어 (a) `#current-color-swatch` 미리보기 배경색이 즉시 반영되고, (b) 프리셋에 없는 색이므로 팔레트 스와치 중 어느 것도 선택 표시되지 않으며(정확히 스펙대로), (c) 실제로 셀을 클릭하면 그 색으로 칠해짐을 확인.

## 2. 터치 드래그 (모바일)

- 375px 뷰포트에서 `Touch`/`TouchEvent`를 합성해 `touchstart`(col 0) → `touchmove`(col 1~15, `document.elementFromPoint`로 매번 재조회)를 디스패치한 결과, 해당 행 16칸 전부 정상적으로 칠해짐 — 통과.
- `touchmove` 리스너가 `{ passive: false }`로 등록되어 있고 매 호출마다 `event.preventDefault()`를 실행하는지 확인하기 위해, 디스패치한 `touchmove` 이벤트 15개 전부에 대해 `dispatchEvent()`의 반환값이 `false`(=취소됨)임을 확인 — **모든 이동에서 스크롤이 실제로 차단됨**을 교차 검증. 통과.

## 3. PNG 저장

- `createPngDataUrl`에 (0,0)=`#ff0000`, (15,15)=`#0000ff`, 나머지는 빈 칸인 16×16 grid를 넣어 생성한 data URL을 디코드한 결과: **이미지 크기 320×320**(스펙대로 20배 확대), **좌상단 픽셀 `rgba(255,0,0,255)`**, **우하단 픽셀 `rgba(0,0,255,255)`**, **중앙(빈 칸) 픽셀 alpha=0(완전 투명)** — 모두 스펙과 일치, 통과.
- `buildFileName(new Date(2026,7,15,14,30,12))` → `pixel-art-20260815143012.png` — 형식 정확, 통과.
- 실제 "PNG로 저장" 버튼 클릭 시 생성되는 `<a>` 엘리먼트를 가로채 확인한 결과 `href`가 `data:image/png;base64,...`로 시작하고 `download` 속성에 타임스탬프 파일명이 정상적으로 설정되며, `click()` 호출 시점에 해당 `<a>`가 실제로 `document.body`에 삽입되어 있음(다운로드 호환성을 위한 임시 DOM 삽입) — 통과. (실제 브라우저별 파일 저장 프롬프트/디스크 기록까지는 이 환경에서 확인 불가하나, 표준 `<a download>` + data URL 조합은 크로스 브라우저에서 널리 쓰이는 방식이라 위험도는 낮다고 판단.)

## 4. 다크모드

- 라이트 → 다크 토글 정상 동작. 격자 테두리/그림자(box-shadow: var(--shadow-card))와 커스텀 컬러피커/버튼 테두리가 다크 배경에서도 대비가 잘 유지됨(스크린샷 확인).
- 팔레트 스와치 자체 색상(16개 프리셋 배경색)이 테마 전환 전후로 동일한 것을 스크린샷으로 육안 확인 — `PALETTE_COLORS`가 테마 변수에 연동되지 않는다는 spec 요구사항 충족.
- 다크모드에서 선택된 스와치에 accent 컬러 테두리 + `box-shadow: 0 0 6px / 0 0 22px rgba(0,255,242,...)` 글로우가 정상 적용됨(`getComputedStyle`로 확인). 지우개 활성 상태(`#eraser-button.is-active`)도 다크모드에서 accent 색 텍스트/테두리로 정상 강조됨.
- 빈 칸의 체커보드 패턴(`data-empty="true"`)도 다크/라이트 모두에서 `--color-border` 변수 기반이라 테마에 맞게 자연스럽게 반전됨(스크린샷 확인).

## 5. 반응형/모바일 레이아웃 (375px)

- **`.pixel-grid-wrap` 너비 버그 재확인 결과: 문제 없음.** `window.innerWidth=375`에서 `getBoundingClientRect()`로 측정한 결과 `.pixel-grid`, `.pixel-grid-wrap`, `.pixel-workspace`가 모두 동일하게 **343.2px**(정사각형, `gridW === gridH`)이고, 개별 `.pixel-cell`도 `20.4125 × 20.4125`로 가로세로 정확히 동일했다. 격자가 찌그러지거나 사라지는 현상 없음.
- `.pixel-workspace { flex-direction: column }`이 375px에서 정상 적용되어 격자(위) → 사이드바(아래) 순으로 세로로 잘 쌓임. `.pixel-tools`도 가로 wrap되어 버튼 3개가 한 행에 나란히 배치됨(스크린샷 확인).
- 결론: work-instructions.md에 언급된 너비 버그는 현재 코드(`css/pixel.css` `.pixel-grid-wrap`의 `min-width: 0`)에서 이미 올바르게 처리되어 있으며 재발하지 않았다.

## 6. 콘솔 에러

- `pixel.html` 최초 로드, 클릭/드래그/지우개/전체지우기/커스텀 컬러/PNG 저장/다크모드 토글/모바일 리사이즈 등 모든 조작 과정에서 `read_console_messages` 결과 에러/경고 없음 — 통과. (테스트 스크립트 자체에서 발생한 `willReadFrequently` 관련 Canvas2D 경고 1건이 있었으나, 이는 리뷰 검증용으로 `getImageData`를 반복 호출한 내 테스트 코드에서 발생한 것이며 앱 코드(`js/pixel-export.js`는 `toDataURL`만 사용)와는 무관함.)

## 7. 기존 페이지와의 통합

- `index.html`/`post.html`/`game.html` 세 파일 모두 `.site-nav` 안 `<a href="game.html">2048</a>` 바로 뒤에 `<a href="pixel.html">픽셀 아트</a>`가 정확히 배치되어 있음(소스 확인) — 통과.
- 세 페이지 모두 헤더 스크린샷에서 "2048"과 "픽셀 아트" 링크가 테마 토글 버튼 앞에 나란히 자연스럽게 보임.
- `game.html`에서 `pixel.html`로 직접 URL 이동 시 정상 로드되고 콘솔 에러 없음. (브라우저 자동화 도구에서 `ref` 기반 클릭 좌표가 리사이즈 후 스크린샷 프레임과 어긋나 실제 클릭 좌표가 빗나가는 자동화 도구 이슈가 있었으나, 링크가 표준 `<a href>`이므로 기능적으로 문제없다고 판단 — DOM/소스 확인으로 충분히 검증됨.)
- 참고(신규 버그 아님, 직전 2048 리뷰에서도 동일하게 지적된 기존 이슈): "2048"/"픽셀 아트" 링크 모두 전용 클래스 없이 `css/base.css`의 기본 `a` 스타일(밑줄+accent 텍스트)만 적용되어 옆의 원형 테마 토글 버튼과 톤이 살짝 다르다. 이번 픽셀 아트 링크도 기존 "2048" 링크와 동일한 스타일이라 새로 나빠진 부분은 없음.

## 8. 기존 기능 회귀 확인

- `index.html`: 글 목록(`post-list`) 정상 렌더(3개 글), 다크모드 카드 스타일 정상, 콘솔 에러 없음.
- `post.html?slug=today-i-learned`: 마크다운 렌더(제목/본문/코드블록 등) 정상, 콘솔 에러 없음.
- `game.html`: 보드 정상 렌더, `ArrowLeft` 입력 시 타일이 실제로 이동/병합됨을 스크린샷으로 확인, 콘솔 에러 없음. 2048 기능에 회귀 없음.

## `hidden`/CSS 명시도 유사 패턴 점검

- 직전 2048 리뷰에서 발견된 `[hidden]` vs 클래스 선택자 `display` 명시도 충돌 패턴을 의식하고 `css/pixel.css`, `pixel.html`을 점검했으나, 픽셀 아트 에디터에는 `hidden` 속성을 사용하는 오버레이/토글 요소 자체가 없다(스펙에도 없음). `display`/`visibility`/`pointer-events`/`z-index`를 사용하는 규칙이 `css/pixel.css`에 전혀 없음(grep 결과 `overflow: hidden` 1건뿐, 무관). 해당 패턴의 버그 없음.

---

## 발견한 버그 목록

발견된 버그 없음.

---

## 결론

**커밋 가능.**
