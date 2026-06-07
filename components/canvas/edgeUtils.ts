// エッジの接続点計算とスライムハンドルの位置決めに使う幾何ロジック（純粋関数）。
// 接続点は保存せず、ここでカードの矩形から動的に算出する（設計書 §4 / §5-3）。

export interface Point {
  x: number;
  y: number;
}

// 絶対座標系での矩形（x, y は左上）
export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

const clamp = (value: number, lo: number, hi: number): number =>
  Math.max(lo, Math.min(hi, value));

export function rectCenter(rect: Rect): Point {
  return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
}

// 矩形の中心 center から相手 other へ伸ばした半直線が、矩形の境界と交わる点を返す。
// center→other 方向で最初に到達する辺（縦/横）までのスケール t を求めて中心から伸ばす。
export function getEdgePoint(center: Point, other: Point, rect: Rect): Point {
  const dx = other.x - center.x;
  const dy = other.y - center.y;
  if (dx === 0 && dy === 0) return center;

  const halfW = rect.width / 2;
  const halfH = rect.height / 2;
  const scaleX = dx !== 0 ? halfW / Math.abs(dx) : Infinity;
  const scaleY = dy !== 0 ? halfH / Math.abs(dy) : Infinity;
  const t = Math.min(scaleX, scaleY);

  return { x: center.x + dx * t, y: center.y + dy * t };
}

// カード内のローカル座標 (px, py) に対し、矩形 (w×h) の周上で最も近い点を返す。
// スライムハンドルを出す位置と、縁までの距離判定に使う。
export function nearestBorderPoint(
  px: number,
  py: number,
  width: number,
  height: number,
): Point {
  const distLeft = px;
  const distRight = width - px;
  const distTop = py;
  const distBottom = height - py;
  const min = Math.min(distLeft, distRight, distTop, distBottom);

  if (min === distLeft) return { x: 0, y: clamp(py, 0, height) };
  if (min === distRight) return { x: width, y: clamp(py, 0, height) };
  if (min === distTop) return { x: clamp(px, 0, width), y: 0 };
  return { x: clamp(px, 0, width), y: height };
}
