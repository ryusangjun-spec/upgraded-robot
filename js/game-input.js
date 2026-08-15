// 2048 입력 처리 모듈.
// 키보드 방향키 + 모바일 터치 스와이프를 "up"|"down"|"left"|"right" 방향 문자열로 통일해
// 동일한 onMove(direction) 콜백에 전달한다(키보드/터치가 로직을 공유).

const KEY_TO_DIRECTION = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
};

const SWIPE_THRESHOLD_PX = 24;

/**
 * 방향키 입력을 감지해 onMove(direction)을 호출한다.
 * 방향키는 페이지 스크롤을 유발하므로 매칭된 키에서만 preventDefault한다.
 * @param {(direction: "up"|"down"|"left"|"right") => void} onMove
 */
export function initKeyboardInput(onMove) {
  document.addEventListener("keydown", (event) => {
    const direction = KEY_TO_DIRECTION[event.key];
    if (!direction) return;
    event.preventDefault();
    onMove(direction);
  });
}

/**
 * 보드 엘리먼트 위의 터치 스와이프를 감지해 onMove(direction)을 호출한다.
 * 임계값(24px) 이상 이동했고 |dx| > |dy|이면 좌우, 아니면 상하로 판정한다.
 * @param {HTMLElement} boardEl
 * @param {(direction: "up"|"down"|"left"|"right") => void} onMove
 */
export function initTouchInput(boardEl, onMove) {
  if (!boardEl) return;

  let startX = 0;
  let startY = 0;
  let tracking = false;

  boardEl.addEventListener(
    "touchstart",
    (event) => {
      if (event.touches.length !== 1) return;
      startX = event.touches[0].clientX;
      startY = event.touches[0].clientY;
      tracking = true;
    },
    { passive: true }
  );

  boardEl.addEventListener(
    "touchmove",
    (event) => {
      if (!tracking) return;
      // 보드 영역 안에서 스와이프하는 동안에는 페이지 스크롤을 막는다(페이지 전체 스크롤은 그대로 둠).
      event.preventDefault();
    },
    { passive: false }
  );

  boardEl.addEventListener("touchend", (event) => {
    if (!tracking) return;
    tracking = false;

    const touch = event.changedTouches[0];
    if (!touch) return;

    const dx = touch.clientX - startX;
    const dy = touch.clientY - startY;

    if (Math.abs(dx) < SWIPE_THRESHOLD_PX && Math.abs(dy) < SWIPE_THRESHOLD_PX) {
      return;
    }

    const direction =
      Math.abs(dx) > Math.abs(dy)
        ? dx > 0
          ? "right"
          : "left"
        : dy > 0
        ? "down"
        : "up";

    onMove(direction);
  });
}

/**
 * 키보드 + 터치 입력을 모두 초기화한다.
 * @param {HTMLElement} boardEl
 * @param {(direction: "up"|"down"|"left"|"right") => void} onMove
 */
export function initInput(boardEl, onMove) {
  initKeyboardInput(onMove);
  initTouchInput(boardEl, onMove);
}
