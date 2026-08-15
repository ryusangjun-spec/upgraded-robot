// 픽셀 아트 에디터 PNG 변환/다운로드 모듈.
// 오프스크린 canvas에 grid를 확대해서 그리고, data URL을 만들어 <a download>로 다운로드를 트리거한다.

const DEFAULT_SCALE = 20;

/**
 * grid(16x16, 색상 문자열 또는 null)를 받아 확대된 PNG의 data URL을 반환한다.
 * 빈 칸(null)은 칠하지 않고 그대로 두어 투명 배경(alpha channel)으로 남긴다.
 * @param {(string|null)[][]} grid
 * @param {number} scale
 * @returns {string}
 */
export function createPngDataUrl(grid, scale = DEFAULT_SCALE) {
  const size = grid.length;
  const canvas = document.createElement("canvas"); // DOM에 삽입하지 않는 오프스크린 canvas
  canvas.width = size * scale;
  canvas.height = size * scale;

  const ctx = canvas.getContext("2d");
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      const color = grid[row][col];
      if (!color) continue; // null이면 그리지 않음 → 투명하게 남음
      ctx.fillStyle = color;
      ctx.fillRect(col * scale, row * scale, scale, scale);
    }
  }

  return canvas.toDataURL("image/png");
}

/**
 * 저장 파일명을 만든다. 예: pixel-art-20260815143012.png
 * 매번 겹치지 않도록 초 단위까지 포함한다.
 * @param {Date} date
 * @returns {string}
 */
export function buildFileName(date = new Date()) {
  const pad = (n) => String(n).padStart(2, "0");
  const stamp =
    `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}` +
    `${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`;
  return `pixel-art-${stamp}.png`;
}

/**
 * data URL을 파일로 다운로드한다(<a download> 트리거).
 * @param {string} dataUrl
 * @param {string} filename
 */
export function downloadDataUrl(dataUrl, filename) {
  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link); // 일부 브라우저 호환성을 위해 잠깐 DOM에 붙였다 제거
  link.click();
  link.remove();
}
