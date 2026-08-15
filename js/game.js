// 2048 게임 엔트리 포인트.
// js/game-state.js(순수 로직) + js/game-render.js(렌더) + js/game-input.js(입력) + js/game-storage.js(저장)를 조립한다.

import {
  createEmptyBoard,
  moveBoard,
  spawnRandomTile,
  hasWon,
  isGameOver,
} from "./game-state.js";
import { renderBoard, renderScore, renderMessage } from "./game-render.js";
import { initInput } from "./game-input.js";
import { loadBestScore, saveBestScoreIfHigher } from "./game-storage.js";

function init() {
  const boardEl = document.getElementById("game-board");
  const scoreEl = document.getElementById("score-value");
  const bestEl = document.getElementById("best-score-value");
  const messageEl = document.getElementById("game-message");
  const textEl = document.getElementById("game-message-text");
  const continueButton = document.getElementById("game-message-continue");
  const resetButton = document.getElementById("reset-button");

  if (!boardEl || !scoreEl || !bestEl || !messageEl || !textEl) return;

  const messageElements = { messageEl, textEl, continueButton };

  let board = createEmptyBoard();
  let score = 0;
  let best = loadBestScore();
  let status = "playing";
  // 2048 타일 달성 승리 메시지는 최초 1회만 트리거한다. 사용자가 "계속하기"를 누르면
  // true로 바뀌어 이후에는 같은 판에서 다시 승리 오버레이가 뜨지 않는다.
  let winAcknowledged = false;

  function computeStatus(currentBoard) {
    if (!winAcknowledged && hasWon(currentBoard)) return "won";
    if (isGameOver(currentBoard)) return "over";
    return "playing";
  }

  function render() {
    renderBoard(boardEl, board);
    renderScore(scoreEl, bestEl, score, best);
    renderMessage(messageElements, status);
  }

  function startNewGame() {
    board = createEmptyBoard();
    board = spawnRandomTile(board);
    board = spawnRandomTile(board);
    score = 0;
    status = "playing";
    winAcknowledged = false;
    render();
  }

  function handleMove(direction) {
    if (status !== "playing") return;

    const result = moveBoard(board, direction);
    if (!result.moved) return;

    board = spawnRandomTile(result.board);
    score += result.scoreGain;

    renderBoard(boardEl, board);
    renderScore(scoreEl, bestEl, score, best);

    best = saveBestScoreIfHigher(score);
    renderScore(scoreEl, bestEl, score, best);

    status = computeStatus(board);
    renderMessage(messageElements, status);
  }

  function handleContinue() {
    winAcknowledged = true;
    status = computeStatus(board);
    renderMessage(messageElements, status);
  }

  initInput(boardEl, handleMove);
  resetButton?.addEventListener("click", startNewGame);
  continueButton?.addEventListener("click", handleContinue);

  startNewGame();
}

init();
