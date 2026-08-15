// 2048 게임 DOM 렌더링 모듈.
// 게임 상태(board, score, best, status)를 받아 화면에 그리는 순수 렌더 함수들.
// DOM 요소는 game.js에서 조회해 인자로 전달한다(js/render-list.js의 renderNotice(container, ...) 방식과 동일한 컨벤션).

const STATUS_MESSAGES = {
  won: "2048 타일을 만들었습니다! 계속 진행할까요?",
  over: "더 이상 이동할 수 없습니다. 게임 오버!",
};

/**
 * 4x4 board 배열을 받아 game-board 컨테이너 안에 16개의 타일 엘리먼트를 새로 그린다.
 * @param {HTMLElement} boardEl
 * @param {number[][]} board
 */
export function renderBoard(boardEl, board) {
  if (!boardEl) return;
  boardEl.innerHTML = "";

  for (const row of board) {
    for (const value of row) {
      const tile = document.createElement("div");
      tile.className = "tile";
      tile.setAttribute("role", "gridcell");
      if (value > 0) {
        tile.dataset.value = String(value);
        tile.textContent = String(value);
      }
      boardEl.appendChild(tile);
    }
  }
}

/**
 * 현재 점수와 최고 점수를 점수판 엘리먼트에 반영한다.
 * @param {HTMLElement} scoreEl
 * @param {HTMLElement} bestEl
 * @param {number} score
 * @param {number} best
 */
export function renderScore(scoreEl, bestEl, score, best) {
  if (scoreEl) scoreEl.textContent = String(score);
  if (bestEl) bestEl.textContent = String(best);
}

/**
 * 게임 상태(status)에 따라 승리/게임오버 메시지 오버레이를 보여주거나 숨긴다.
 * status가 "won"일 때만 "계속하기" 버튼을 노출한다.
 * @param {{ messageEl: HTMLElement, textEl: HTMLElement, continueButton: HTMLElement }} elements
 * @param {"playing"|"won"|"over"} status
 */
export function renderMessage({ messageEl, textEl, continueButton }, status) {
  if (!messageEl || !textEl) return;

  if (status === "playing") {
    messageEl.hidden = true;
    if (continueButton) continueButton.hidden = true;
    return;
  }

  textEl.textContent = STATUS_MESSAGES[status] || "";
  messageEl.hidden = false;
  if (continueButton) continueButton.hidden = status !== "won";
}

/**
 * board/score/best/status를 한번에 받아 보드, 점수판, 메시지 영역을 모두 다시 그리는 편의 함수.
 * @param {object} elements - { boardEl, scoreEl, bestEl, messageEl, textEl, continueButton }
 * @param {{ board: number[][], score: number, best: number, status: "playing"|"won"|"over" }} state
 */
export function renderGame(elements, state) {
  renderBoard(elements.boardEl, state.board);
  renderScore(elements.scoreEl, elements.bestEl, state.score, state.best);
  renderMessage(elements, state.status);
}
