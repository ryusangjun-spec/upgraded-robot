# 지침: 2048 게임 UI/입력/통합 구현 (Work 단계 — 트랙 B)

## 범위 (이 지침을 벗어나는 작업 금지)
다음 파일만 만들거나 수정할 수 있다:
- `game.html` (신규)
- `css/game.css` (신규)
- `js/game-render.js` (신규)
- `js/game-input.js` (신규)
- `js/game-storage.js` (신규)
- `js/game.js` (신규, 엔트리 포인트)
- `index.html` (기존 파일 — `site-nav` 안에 2048 링크 한 줄만 추가)
- `post.html` (기존 파일 — `site-nav` 안에 2048 링크 한 줄만 추가)

`js/game-state.js`는 이미 완성되어 있다. **이 파일은 절대 수정하지 말고 그대로 import해서 사용한다.** 그 외 `css/tokens.css`, `css/base.css`, `css/layout.css`, `css/components.css`, `js/theme.js` 등 기존 파일도 수정하지 않는다.

## 참고 문서
- `tasks/2048-game/spec.md` 전체, 특히 3절(UI/레이아웃), 4절(입력 처리), 5절(점수판), 6절(통합 방식)을 그대로 따른다.
- `js/game-state.js`를 먼저 읽고 실제 export된 함수 시그니처를 확인한 뒤 그에 맞춰 `game.js`를 작성한다 (spec.md와 실제 구현이 100% 일치하지만, 반드시 실제 파일을 열어 확인할 것).

## 구현 요구사항 요약 (세부는 spec.md 우선)
- `game.html`: `index.html`/`post.html`과 동일한 `site-header`(로고+테마 토글) + `container` 구조. 다크모드 초기화 인라인 스크립트도 동일하게 포함. `css/tokens.css`, `base.css`, `layout.css`, `components.css`, `game.css` 링크. `js/theme.js`, `js/game.js`(`type="module"`) 로드.
- 게임 보드(4×4 그리드), 점수판(현재 점수 + 최고 점수), "새 게임" 리셋 버튼, 게임 오버/승리 메시지 영역.
- `css/game.css`: 기존 `css/tokens.css`의 CSS 변수(`--color-*`, `--space-*`, `--radius`, `--shadow-glow`, `--font-mono` 등)를 재사용해서 기존 사이트와 톤을 맞춘다. 다크모드(`[data-theme="dark"]`)도 반드시 함께 확인.
- `js/game-render.js`: 게임 상태(board, score, best, status)를 받아 DOM에 그리는 순수 렌더 함수들.
- `js/game-input.js`: 키보드 방향키(`ArrowUp/Down/Left/Right`, `preventDefault` 처리) + 모바일 터치 스와이프. 최종적으로 `"up"|"down"|"left"|"right"` 방향 문자열을 하나의 콜백으로 전달 (키보드/터치가 로직 공유).
- `js/game-storage.js`: `localStorage` 키 `"game2048BestScore"`로 최고 점수 read/write.
- `js/game.js`: 위 모듈들과 `js/game-state.js`를 조립하는 엔트리 포인트. 게임 시작 시 초기 보드 생성(빈 보드 + 타일 2개 생성), 이동마다 `moveBoard` → `moved`면 `spawnRandomTile` → 렌더 → 최고점수 저장 → 승리/게임오버 체크 순서로 처리.
- `index.html`, `post.html`: `<nav class="site-nav">` 안, `#theme-toggle` 버튼 앞에 `<a href="game.html">2048</a>` 한 줄만 추가 (기존 구조/스타일 클래스 재사용, 새 CSS 불필요하면 추가하지 않음).

## 완료 후
최종 보고에는: 만든/수정한 파일 목록, 각 파일의 역할 한 줄 요약, 그리고 직접 확인하지 못해 Review 단계에서 반드시 브라우저로 확인해야 할 사항(예: 실제 키보드/터치 동작, 다크모드 시각적 결과)을 포함해라.
