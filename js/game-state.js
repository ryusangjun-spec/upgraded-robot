// 2048 게임 순수 로직 모듈.
// DOM/localStorage 접근 없이 board 배열을 입력받아 새 board(또는 파생 값)를 반환하는
// 순수 함수만 담는다. js/game-render.js, js/game.js 등에서 import해서 사용한다.

const BOARD_SIZE = 4;
const WIN_VALUE = 2048;

/**
 * 4x4 빈 보드를 생성한다. 빈 칸은 0.
 * @returns {number[][]}
 */
export function createEmptyBoard() {
  return Array.from({ length: BOARD_SIZE }, () => Array(BOARD_SIZE).fill(0));
}

/**
 * 정사각 2차원 배열을 시계방향으로 90도씩 times번 회전한 새 배열을 반환한다.
 * 전치(transpose) + 각 행 반전 조합으로 구현한다. 원본은 변경하지 않는다.
 * @param {number[][]} board
 * @param {number} times - 0~3 사이 회전 횟수 (음수/4 이상도 허용, 나머지 연산으로 정규화)
 * @returns {number[][]}
 */
export function rotateBoard(board, times) {
  const normalized = ((times % 4) + 4) % 4;
  let result = board.map((row) => row.slice());
  for (let t = 0; t < normalized; t++) {
    const size = result.length;
    const rotated = Array.from({ length: size }, () => Array(size).fill(0));
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        rotated[c][size - 1 - r] = result[r][c];
      }
    }
    result = rotated;
  }
  return result;
}

/**
 * 한 행을 왼쪽으로 밀고 병합한다.
 * - 0이 아닌 값만 순서대로 추출
 * - 왼쪽부터 인접한 두 값이 같으면 1회만 합침(합쳐진 칸은 같은 턴에 재병합되지 않음)
 * - 부족한 길이는 뒤에 0으로 채워 원래 길이 유지
 * @param {number[]} row
 * @returns {{ row: number[], scoreGain: number, moved: boolean }}
 */
export function moveRowLeft(row) {
  const size = row.length;
  const values = row.filter((v) => v !== 0);
  const merged = [];
  let scoreGain = 0;

  let i = 0;
  while (i < values.length) {
    const current = values[i];
    const next = values[i + 1];
    if (next !== undefined && next === current) {
      const mergedValue = current * 2;
      merged.push(mergedValue);
      scoreGain += mergedValue;
      i += 2; // 합쳐진 두 칸은 모두 소비하고, 결과 칸은 다시 병합 대상에서 제외
    } else {
      merged.push(current);
      i += 1;
    }
  }

  while (merged.length < size) {
    merged.push(0);
  }

  let moved = false;
  for (let idx = 0; idx < size; idx++) {
    if (merged[idx] !== row[idx]) {
      moved = true;
      break;
    }
  }

  return { row: merged, scoreGain, moved };
}

// direction -> "왼쪽으로 밀기" 문제로 정규화하기 위한 회전 횟수,
// 그리고 결과를 원래 방향으로 되돌리기 위한 역회전 횟수 매핑.
const DIRECTION_TO_ROTATION = {
  left: 0,
  up: 3,
  right: 2,
  down: 1,
};

/**
 * 보드를 주어진 방향으로 이동/병합한다.
 * 보드를 회전시켜 "왼쪽으로 밀기" 로직(moveRowLeft)을 재사용한 뒤 역회전으로 복원한다.
 * @param {number[][]} board
 * @param {"up"|"down"|"left"|"right"} direction
 * @returns {{ board: number[][], scoreGain: number, moved: boolean }}
 */
export function moveBoard(board, direction) {
  const rotateTimes = DIRECTION_TO_ROTATION[direction];
  if (rotateTimes === undefined) {
    throw new Error(`Invalid direction: ${direction}`);
  }

  const rotated = rotateBoard(board, rotateTimes);
  let scoreGain = 0;
  let moved = false;

  const movedRows = rotated.map((row) => {
    const result = moveRowLeft(row);
    scoreGain += result.scoreGain;
    if (result.moved) moved = true;
    return result.row;
  });

  // rotateTimes만큼 돌렸으니, 원래 방향으로 되돌리려면 (4 - rotateTimes)만큼 다시 회전.
  const restored = rotateBoard(movedRows, (4 - rotateTimes) % 4);

  return { board: restored, scoreGain, moved };
}

/**
 * 빈 칸(값 0) 중 무작위 한 곳에 90% 확률로 2, 10% 확률로 4를 채운 새 보드를 반환한다.
 * 빈 칸이 없으면 원본과 값이 같은 새 배열(변경 없음)을 반환한다.
 * @param {number[][]} board
 * @returns {number[][]}
 */
export function spawnRandomTile(board) {
  const emptyCells = [];
  for (let r = 0; r < board.length; r++) {
    for (let c = 0; c < board[r].length; c++) {
      if (board[r][c] === 0) {
        emptyCells.push([r, c]);
      }
    }
  }

  const next = board.map((row) => row.slice());
  if (emptyCells.length === 0) {
    return next;
  }

  const [r, c] = emptyCells[Math.floor(Math.random() * emptyCells.length)];
  next[r][c] = Math.random() < 0.9 ? 2 : 4;
  return next;
}

/**
 * 4방향 중 하나라도 유효한 이동(moved === true)이 가능하면 true.
 * @param {number[][]} board
 * @returns {boolean}
 */
export function canMove(board) {
  return ["up", "down", "left", "right"].some(
    (direction) => moveBoard(board, direction).moved
  );
}

/**
 * 보드에 WIN_VALUE(2048) 이상 값이 하나라도 있으면 true.
 * @param {number[][]} board
 * @returns {boolean}
 */
export function hasWon(board) {
  return board.some((row) => row.some((value) => value >= WIN_VALUE));
}

/**
 * 빈 칸이 없고 어떤 방향으로도 이동이 불가능하면 true.
 * @param {number[][]} board
 * @returns {boolean}
 */
export function isGameOver(board) {
  const hasEmptyCell = board.some((row) => row.some((value) => value === 0));
  if (hasEmptyCell) return false;
  return !canMove(board);
}
