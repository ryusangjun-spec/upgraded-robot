// 픽셀 아트 에디터 순수 로직 모듈.
// 16x16 grid 상태(색상 문자열 또는 null)와 팔레트 상수, 상태를 바꾸는 순수 함수들을 담는다.
// 2048의 board(js/game-state.js)와 동일하게 원본을 변경하지 않고 새 배열을 반환하는 불변 업데이트 패턴을 따른다.

export const GRID_SIZE = 16;

/**
 * 16x16 크기의 빈 grid(모든 칸이 null)를 만든다.
 * @returns {(string|null)[][]}
 */
export function createEmptyGrid() {
  return Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(null));
}

/**
 * (row, col) 칸을 color로 칠한 새 grid를 반환한다. color가 null이면 지우개(빈 칸)로 처리.
 * 범위를 벗어난 좌표는 무시하고 원본과 값이 같은 새 배열을 반환한다.
 * @param {(string|null)[][]} grid
 * @param {number} row
 * @param {number} col
 * @param {string|null} color
 * @returns {(string|null)[][]}
 */
export function setPixel(grid, row, col, color) {
  const next = grid.map((r) => r.slice());
  if (row < 0 || row >= GRID_SIZE || col < 0 || col >= GRID_SIZE) return next;
  next[row][col] = color;
  return next;
}

/**
 * grid를 초기 상태(모든 칸 빈 칸)로 되돌린다.
 * @returns {(string|null)[][]}
 */
export function clearGrid() {
  return createEmptyGrid();
}

// 고정 16색 프리셋(iOS 시스템 팔레트류의 흔한 조합).
// 다크모드 여부와 무관하게 항상 동일한 값을 쓴다 — 그림 데이터는 사용자 콘텐츠이므로
// css/tokens.css의 테마 변수에 연동시키지 않는다(테마를 토글해도 그려둔 그림 색이 바뀌면 안 됨).
export const PALETTE_COLORS = [
  "#000000", "#ffffff", "#ff3b30", "#ff9500",
  "#ffcc00", "#34c759", "#00c7be", "#007aff",
  "#5856d6", "#af52de", "#ff2d55", "#a2845e",
  "#8e8e93", "#c7c7cc", "#5c2d91", "#004d40",
];
