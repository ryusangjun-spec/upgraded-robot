// 2048 최고 점수 localStorage 저장 모듈.
// js/theme.js가 localStorage.getItem("theme")/setItem("theme", next) 패턴을 쓰는 것과 동일한 방식.

const BEST_SCORE_KEY = "game2048BestScore";

/**
 * 저장된 최고 점수를 읽는다. 값이 없거나 유효하지 않으면 0을 반환한다.
 * @returns {number}
 */
export function loadBestScore() {
  const raw = localStorage.getItem(BEST_SCORE_KEY);
  const value = Number(raw);
  return Number.isFinite(value) ? value : 0;
}

/**
 * score가 저장된 최고 점수보다 크면 갱신하고 새 최고 점수를 반환한다.
 * 그렇지 않으면 기존 최고 점수를 그대로 반환한다.
 * @param {number} score
 * @returns {number}
 */
export function saveBestScoreIfHigher(score) {
  const best = loadBestScore();
  if (score > best) {
    localStorage.setItem(BEST_SCORE_KEY, String(score));
    return score;
  }
  return best;
}
