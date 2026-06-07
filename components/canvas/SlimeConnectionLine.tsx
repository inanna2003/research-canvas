// ドラッグ中の接続線（設計書 §5-3 の接続UI）。
// React Flow 標準の線は、移動するスライムハンドルの古い測定値を使うため始点がずれる。
// そこで自前で描画し、始点は接続元カードの縁、終点は相手カードにホバー中はその縁へ
// スナップ（cx/cy を CSS トランジションさせてスナップ風アニメに）、ホバー外はカーソルに。
import type { ConnectionLineComponentProps, InternalNode } from '@xyflow/react';
import { getEdgePoint, rectCenter, type Point, type Rect } from './edgeUtils';

function rectOf(node: InternalNode): Rect {
  const pos = node.internals.positionAbsolute;
  return {
    x: pos.x,
    y: pos.y,
    width: node.measured?.width ?? 288,
    height: node.measured?.height ?? 160,
  };
}

export function SlimeConnectionLine({
  fromNode,
  toNode,
  toX,
  toY,
}: ConnectionLineComponentProps) {
  if (!fromNode) return null;

  const sourceRect = rectOf(fromNode);
  const sourceCenter = rectCenter(sourceRect);

  let start: Point;
  let end: Point;
  if (toNode) {
    // 相手カードの上：両端を縁で結ぶ（中心を貫通しない）
    const targetRect = rectOf(toNode);
    const targetCenter = rectCenter(targetRect);
    start = getEdgePoint(sourceCenter, targetCenter, sourceRect);
    end = getEdgePoint(targetCenter, sourceCenter, targetRect);
  } else {
    // 何も無い場所：始点は縁、終点はカーソル
    const cursor = { x: toX, y: toY };
    start = getEdgePoint(sourceCenter, cursor, sourceRect);
    end = cursor;
  }

  return (
    <g>
      <path
        d={`M ${start.x},${start.y} L ${end.x},${end.y}`}
        fill="none"
        stroke="var(--color-accent)"
        strokeWidth={2}
        strokeDasharray="5 4"
      />
      <circle cx={start.x} cy={start.y} r={3} fill="var(--color-accent)" />
      <circle cx={end.x} cy={end.y} r={4.5} fill="var(--color-accent)" />
    </g>
  );
}
