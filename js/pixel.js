// 픽셀 아트 에디터 엔트리 포인트.
// js/pixel-state.js(순수 로직) + js/pixel-render.js(렌더) + js/pixel-input.js(입력) + js/pixel-export.js(PNG 저장)를 조립한다.

import { createEmptyGrid, setPixel, clearGrid, PALETTE_COLORS } from "./pixel-state.js";
import {
  renderGrid,
  updateCell,
  renderPalette,
  renderCurrentColor,
  renderToolState,
} from "./pixel-render.js";
import { initInput } from "./pixel-input.js";
import { createPngDataUrl, buildFileName, downloadDataUrl } from "./pixel-export.js";

function init() {
  const gridEl = document.getElementById("pixel-grid");
  const paletteEl = document.getElementById("palette");
  const currentColorSwatchEl = document.getElementById("current-color-swatch");
  const customColorPickerEl = document.getElementById("custom-color-picker");
  const eraserButton = document.getElementById("eraser-button");
  const clearButton = document.getElementById("clear-button");
  const saveButton = document.getElementById("save-button");

  if (!gridEl || !paletteEl || !currentColorSwatchEl) return;

  let grid = createEmptyGrid();
  let currentColor = PALETTE_COLORS[0];
  /** @type {"brush"|"eraser"} */
  let activeTool = "brush";

  function render() {
    renderGrid(gridEl, grid);
    renderPalette(paletteEl, PALETTE_COLORS, currentColor);
    renderCurrentColor(currentColorSwatchEl, currentColor);
    renderToolState(eraserButton, activeTool);
  }

  function handlePaint(row, col) {
    const color = activeTool === "eraser" ? null : currentColor;
    grid = setPixel(grid, row, col, color);
    updateCell(gridEl, row, col, color);
  }

  function selectColor(color) {
    currentColor = color;
    activeTool = "brush";
    renderPalette(paletteEl, PALETTE_COLORS, currentColor);
    renderCurrentColor(currentColorSwatchEl, currentColor);
    renderToolState(eraserButton, activeTool);
  }

  function toggleEraser() {
    activeTool = activeTool === "eraser" ? "brush" : "eraser";
    renderToolState(eraserButton, activeTool);
  }

  function handleClear() {
    grid = clearGrid();
    renderGrid(gridEl, grid);
  }

  function handleSave() {
    const dataUrl = createPngDataUrl(grid);
    downloadDataUrl(dataUrl, buildFileName());
  }

  paletteEl.addEventListener("click", (event) => {
    const swatch = event.target.closest?.(".palette-swatch");
    if (!swatch) return;
    selectColor(swatch.dataset.color);
  });

  customColorPickerEl?.addEventListener("input", (event) => {
    selectColor(event.target.value);
  });

  eraserButton?.addEventListener("click", toggleEraser);
  clearButton?.addEventListener("click", handleClear);
  saveButton?.addEventListener("click", handleSave);

  initInput(gridEl, handlePaint);

  render();
}

init();
