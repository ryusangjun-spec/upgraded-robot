// 픽셀 아트 에디터 입력 처리 모듈.
// 마우스 클릭+드래그, 터치 드래그를 onPaint(row, col) 콜백으로 통일한다.

/**
 * 그리드 컨테이너에 마우스 클릭+드래그 페인팅을 초기화한다.
 * pointerdown 대신 mousedown/mousemove/mouseup을 쓴다 — pointerdown은 브라우저가 자동으로
 * 포인터 캡처를 걸어 이후 pointerover가 원래 눌렀던 엘리먼트에서만 발생할 수 있어
 * 드래그로 다른 칸에 진입했는지 판단하기 번거롭다. mousemove는 캡처가 없어
 * event.target이 실제 마우스 아래 엘리먼트를 그대로 가리킨다.
 * @param {HTMLElement} gridEl
 * @param {(row: number, col: number) => void} onPaint
 */
export function initMouseInput(gridEl, onPaint) {
  if (!gridEl) return;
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

/**
 * 그리드 컨테이너에 터치 드래그 페인팅을 초기화한다.
 * 터치는 touchstart에서 시작한 엘리먼트가 이후 touchmove/touchend에서도 event.target으로
 * 고정되므로(마우스와 달리 캡처됨), document.elementFromPoint로 손가락 아래 실제 엘리먼트를
 * 매번 다시 조회해야 한다.
 * @param {HTMLElement} gridEl
 * @param {(row: number, col: number) => void} onPaint
 */
export function initTouchInput(gridEl, onPaint) {
  if (!gridEl) return;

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

/**
 * 마우스 + 터치 입력을 함께 초기화한다(js/game-input.js의 initInput 패턴과 동일한 조립 방식).
 * @param {HTMLElement} gridEl
 * @param {(row: number, col: number) => void} onPaint
 */
export function initInput(gridEl, onPaint) {
  initMouseInput(gridEl, onPaint);
  initTouchInput(gridEl, onPaint);
}
