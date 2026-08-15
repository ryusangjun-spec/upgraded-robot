# 지침: 픽셀 아트 에디터 구현 (Work 단계)

## 범위 (이 지침을 벗어나는 작업 금지)
다음 파일만 만들거나 수정할 수 있다:
- `pixel.html` (신규)
- `css/pixel.css` (신규)
- `js/pixel-state.js` (신규)
- `js/pixel-render.js` (신규)
- `js/pixel-input.js` (신규)
- `js/pixel-export.js` (신규)
- `js/pixel.js` (신규, 엔트리 포인트)
- `index.html`, `post.html`, `game.html` (기존 파일 — `site-nav` 안, 기존 `<a href="game.html">2048</a>` 바로 뒤에 픽셀 아트 링크 한 줄만 추가)

그 외 파일(`css/tokens.css`, `css/base.css`, `css/layout.css`, `css/components.css`, `css/game.css`, `js/theme.js`, `js/game-*.js`)은 절대 수정하지 않는다.

## 참고 문서
`tasks/pixel-art-editor/spec.md` 전체를 그대로 따른다. 이미 함수 시그니처, 실제 코드 예시, CSS 상세까지 적혀 있으니 그대로 구현하면 된다. 필요하면 기존 구현 예시로 `game.html`, `css/game.css`, `js/game-render.js`, `js/game-input.js`, `js/game.js`를 참고해서 코드 스타일과 관례를 맞춰라.

## 구현 순서 (spec.md 8절 권고 그대로)
1. 그리기 코어 먼저: `js/pixel-state.js`(상태/팔레트 상수) → `js/pixel-render.js`(격자 렌더) → `js/pixel-input.js`(마우스+터치) → `pixel.html`/`css/pixel.css` 기본 골격을 붙여 **브라우저에서 클릭/드래그로 칠해지는지 먼저 눈으로 확인**한다.
2. 그 다음 팔레트 UI, 지우개/전체 지우기 도구, `js/pixel-export.js`(PNG 저장)를 붙인다.
3. 마지막으로 `index.html`/`post.html`/`game.html`에 네비게이션 링크를 추가한다.

## 완료 후
로컬 서버(`python -m http.server`)와 브라우저 도구로 실제 동작을 확인해라: 클릭/드래그로 여러 칸이 연속으로 칠해지는지, 지우개가 동작하는지, 전체 지우기가 동작하는지, "PNG로 저장" 버튼을 눌렀을 때 실제로 320×320 PNG가 다운로드되는지, 커스텀 컬러 피커가 동작하는지, 다크모드에서도 확인.

최종 보고에는: 만든/수정한 파일 목록과 각 파일 역할 한 줄 요약, 직접 확인한 것과 확인 결과, Review 단계에서 반드시 재확인해야 할 사항(예: 실제 모바일 터치 드래그, 다양한 브라우저에서 PNG 다운로드 동작)을 포함해라. 250단어 이내.
