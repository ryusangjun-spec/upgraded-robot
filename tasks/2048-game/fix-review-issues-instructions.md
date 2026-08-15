# 지침: Review 단계에서 발견된 버그 수정

## 범위 (이 지침을 벗어나는 작업 금지)
다음 파일만 수정할 수 있다:
- `css/game.css`
- `js/game.js`
- `css/components.css` (`.site-nav` 내부 링크 스타일 관련 최소한의 규칙 추가만 허용)

그 외 파일(`js/game-state.js`, `game.html`, `js/game-render.js`, `js/game-input.js`, `js/game-storage.js`, `index.html`, `post.html`, `css/tokens.css`, `css/base.css`, `css/layout.css`)은 수정하지 않는다.

## 참고 문서
`tasks/2048-game/review.md`를 먼저 읽고 아래 3개 이슈의 정확한 원인 설명을 확인해라.

## 고쳐야 할 것

### 1. [blocking] 게임 오버/승리 오버레이가 항상 보드를 덮고 있음
- 원인: `css/game.css`의 `.game-message { display: flex; }` 같은 규칙이 명시도(specificity)에서 브라우저 기본 `[hidden]` 규칙을 이겨서, `hidden` 속성이 있어도 실제로는 계속 보이는 상태(보드 위에 겹쳐짐). 이 때문에 모바일 터치 스와이프가 오버레이에 막혀 전혀 동작하지 않고, 다크모드에서 타일 글자가 흐릿하게 보이는 현상까지 함께 발생.
- 수정: `.game-message[hidden] { display: none; }` 규칙을 추가하거나, `.game-message`의 `display: flex`를 `:not([hidden])` 조건부로 바꿔서 `hidden` 속성이 있을 때는 확실히 렌더링에서 빠지도록 한다. 수정 후 `hidden` 속성이 있을 때 오버레이가 클릭/터치 이벤트를 가로채지 않는지(예: `pointer-events`까지 고려) 확인.

### 2. [minor] 승리와 게임오버가 동시에 발생하면 승리 화면이 안 뜸
- 원인: `js/game.js`의 상태 판정 로직이 `isGameOver`를 `hasWon`보다 먼저 체크해서, 마지막 이동으로 2048을 만들면서 동시에 보드가 꽉 차는 경우 게임오버로만 처리됨.
- 수정: 매 이동 후 상태를 판정하는 함수에서 `hasWon` 체크를 `isGameOver` 체크보다 먼저 하도록 순서를 바꾼다 (이미 승리를 인지한 이후에는 기존처럼 계속하기가 가능해야 하므로, 승리 우선 판정 로직을 지켜라).

### 3. [minor] "2048" 네비게이션 링크 스타일이 기존 헤더와 안 어울림
- `css/components.css`에 `.site-nav` 내부 텍스트 링크용 최소한의 규칙을 추가해서 `#theme-toggle` 버튼과 톤이 맞도록 한다 (예: `text-decoration: none`, `color: var(--color-fg)` 또는 `var(--color-fg-muted)`, hover 시 `var(--color-accent)`, 폰트는 헤더의 `var(--font-mono)`와 통일). 과하게 새 클래스를 만들 필요 없이 `.site-nav a`처럼 자연스러운 선택자를 쓴다.

## 완료 후
세 가지를 모두 고친 뒤, 가능하다면 로컬 서버로 간단히 재확인(오버레이가 `hidden` 상태일 때 안 보이는지, 터치 이벤트가 보드까지 도달하는지)하고 결과를 보고에 포함해라. 최종 보고는 각 수정 사항 요약과 재확인 결과로, 250단어 이내로 작성해라.
