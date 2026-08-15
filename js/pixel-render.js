// 픽셀 아트 에디터 DOM 렌더링 모듈.
// grid 상태를 받아 격자 셀, 팔레트 스와치, 현재 색상 미리보기를 화면에 그리는 순수 렌더 함수들.
// DOM 요소는 pixel.js에서 조회해 인자로 전달한다(js/game-render.js와 동일한 컨벤션).

import { GRID_SIZE } from "./pixel-state.js";

/**
 * 16x16 grid를 받아 pixel-grid 컨테이너 안에 256개의 셀 엘리먼트를 새로 그린다.
 * 각 셀은 dataset.row/dataset.col로 주소 지정되어 입력 처리에서 히트테스트에 쓰인다.
 * @param {HTMLElement} gridEl
 * @param {(string|null)[][]} grid
 */
export function renderGrid(gridEl, grid) {
  if (!gridEl) return;
  gridEl.innerHTML = "";

  for (let row = 0; row < GRID_SIZE; row++) {
    for (let col = 0; col < GRID_SIZE; col++) {
      const color = grid[row][col];
      const cell = document.createElement("div");
      cell.className = "pixel-cell";
      cell.setAttribute("role", "gridcell");
      cell.dataset.row = String(row);
      cell.dataset.col = String(col);
      if (color) {
        cell.style.backgroundColor = color;
        cell.dataset.empty = "false";
      } else {
        cell.style.backgroundColor = "";
        cell.dataset.empty = "true";
      }
      gridEl.appendChild(cell);
    }
  }
}

/**
 * 이미 그려진 grid의 셀 하나만 갱신한다(전체 재렌더 없이 칠할 때마다 호출).
 * @param {HTMLElement} gridEl
 * @param {number} row
 * @param {number} col
 * @param {string|null} color
 */
export function updateCell(gridEl, row, col, color) {
  if (!gridEl) return;
  const cell = gridEl.querySelector(
    `.pixel-cell[data-row="${row}"][data-col="${col}"]`
  );
  if (!cell) return;
  if (color) {
    cell.style.backgroundColor = color;
    cell.dataset.empty = "false";
  } else {
    cell.style.backgroundColor = "";
    cell.dataset.empty = "true";
  }
}

/**
 * 고정 팔레트 색상들을 palette 컨테이너에 스와치 버튼으로 렌더링한다.
 * 현재 선택된 색상(currentColor)과 일치하는 스와치에 is-selected 클래스를 준다.
 * @param {HTMLElement} paletteEl
 * @param {string[]} colors
 * @param {string} currentColor
 */
export function renderPalette(paletteEl, colors, currentColor) {
  if (!paletteEl) return;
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

/**
 * 현재 색상 미리보기 박스의 배경색을 갱신한다.
 * @param {HTMLElement} swatchEl
 * @param {string} color
 */
export function renderCurrentColor(swatchEl, color) {
  if (!swatchEl) return;
  swatchEl.style.backgroundColor = color;
}

/**
 * 지우개 버튼의 활성 표시(is-active 클래스)를 현재 도구 상태에 맞게 갱신한다.
 * @param {HTMLElement} eraserButtonEl
 * @param {"brush"|"eraser"} activeTool
 */
export function renderToolState(eraserButtonEl, activeTool) {
  if (!eraserButtonEl) return;
  eraserButtonEl.classList.toggle("is-active", activeTool === "eraser");
}
