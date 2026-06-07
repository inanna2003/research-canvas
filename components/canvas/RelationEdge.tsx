// カスタムエッジ（設計書 §5-3 RelationEdge）。
// source/target カードの中心を結ぶ直線と各矩形の交点を接続点として描く（縁で止まる）。
// カードが動けば useInternalNode から最新の位置・実測サイズを取り直すため自動追従する。
// ・名前/色/線種/矢印(始点・終点)は設定（data.style）から
// ・同じ2カード間の複数エッジ（向き問わず）は、通し番号で法線方向に均等オフセットして
//   重ならないようにする（N本対応）。
import {
  BaseEdge,
  EdgeLabelRenderer,
  useInternalNode,
  useStore,
  type EdgeProps,
  type InternalNode,
} from '@xyflow/react';
import type { RelationStyle, RelationType } from '@/types';
import { getEdgePoint, rectCenter, type Point, type Rect } from './edgeUtils';
import { dashArray, FALLBACK_RELATION_STYLE } from '@/lib/relation';
import { ArrowMarkerDef } from './arrowMarker';
import { removeRelation } from '@/lib/storage';

export interface RelationEdgeData extends Record<string, unknown> {
  relationType: RelationType;
  projectId: string;
  style?: RelationStyle;
}

function toRect(node: InternalNode): Rect {
  const pos = node.internals.positionAbsolute;
  return {
    x: pos.x,
    y: pos.y,
    width: node.measured?.width ?? 288,
    height: node.measured?.height ?? 160,
  };
}

// 同じ2カード間（向き問わず）のエッジ群における、このエッジの中央寄せ通し番号と本数。
function useSiblingOffset(id: string, source: string, target: string) {
  return useStore((s) => {
    const ids = s.edges
      .filter(
        (e) =>
          (e.source === source && e.target === target) ||
          (e.source === target && e.target === source),
      )
      .map((e) => e.id)
      .sort();
    const count = ids.length;
    const index = ids.indexOf(id);
    const centered = count <= 1 ? 0 : index - (count - 1) / 2;
    return { centered, count };
  });
}

export function RelationEdge({ id, source, target, data }: EdgeProps) {
  const sourceNode = useInternalNode(source);
  const targetNode = useInternalNode(target);
  const { centered } = useSiblingOffset(id, source, target);

  const edgeData = data as RelationEdgeData | undefined;
  const projectId = edgeData?.projectId ?? '';
  const style = edgeData?.style ?? FALLBACK_RELATION_STYLE;

  if (!sourceNode || !targetNode) return null;

  const sourceRect = toRect(sourceNode);
  const targetRect = toRect(targetNode);
  const sp = getEdgePoint(rectCenter(sourceRect), rectCenter(targetRect), sourceRect);
  const tp = getEdgePoint(rectCenter(targetRect), rectCenter(sourceRect), targetRect);

  const mid: Point = { x: (sp.x + tp.x) / 2, y: (sp.y + tp.y) / 2 };

  let path: string;
  let labelX = mid.x;
  let labelY = mid.y;
  if (centered === 0) {
    path = `M ${sp.x},${sp.y} L ${tp.x},${tp.y}`;
  } else {
    let dx = tp.x - sp.x;
    let dy = tp.y - sp.y;
    if (source > target) {
      dx = -dx;
      dy = -dy;
    }
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const STEP = 36;
    const cx = mid.x + nx * centered * STEP * 2;
    const cy = mid.y + ny * centered * STEP * 2;
    path = `M ${sp.x},${sp.y} Q ${cx},${cy} ${tp.x},${tp.y}`;
    labelX = 0.25 * sp.x + 0.5 * cx + 0.25 * tp.x;
    labelY = 0.25 * sp.y + 0.5 * cy + 0.25 * tp.y;
  }

  // 矢印（始点/終点）はこのエッジ専用に定義し、色を個別に反映する
  const startMarkerId = `rc-marker-${id}-start`;
  const endMarkerId = `rc-marker-${id}-end`;
  const markerStart = style.arrowStart === 'none' ? undefined : `url(#${startMarkerId})`;
  const markerEnd = style.arrowEnd === 'none' ? undefined : `url(#${endMarkerId})`;
  // 種別名が空のときは中央のチップ（枠）を出さない
  const showChip = style.label.trim().length > 0;

  return (
    <>
      {(style.arrowStart !== 'none' || style.arrowEnd !== 'none') && (
        <defs>
          {style.arrowStart !== 'none' && (
            <ArrowMarkerDef id={startMarkerId} arrow={style.arrowStart} color={style.color} />
          )}
          {style.arrowEnd !== 'none' && (
            <ArrowMarkerDef id={endMarkerId} arrow={style.arrowEnd} color={style.color} />
          )}
        </defs>
      )}
      <BaseEdge
        id={id}
        path={path}
        markerStart={markerStart}
        markerEnd={markerEnd}
        style={{ stroke: style.color, strokeWidth: 2, strokeDasharray: dashArray(style.dash) }}
      />
      <EdgeLabelRenderer>
        {/* 中央寄せのアンカーは chip（または 0 サイズの placeholder）のみ。
            × ボタンは絶対配置なので、不可視時もチップ中心がずれない。 */}
        <div
          className="nodrag nopan group absolute"
          style={{
            transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
            pointerEvents: 'all',
          }}
        >
          {showChip ? (
            <span
              className="block rounded-full border bg-paper-raised px-2 py-0.5 text-[11px] font-medium shadow-sm"
              style={{ color: style.color, borderColor: style.color }}
            >
              {style.label}
            </span>
          ) : (
            <span aria-hidden style={{ display: 'block', width: 0, height: 0 }} />
          )}

          <button
            type="button"
            aria-label="関係を削除"
            onClick={() => void removeRelation(projectId, id)}
            className="absolute flex size-4 items-center justify-center rounded-full bg-ink/70 text-paper-raised opacity-0 transition group-hover:opacity-100"
            style={{
              top: '50%',
              left: showChip ? '100%' : '50%',
              marginLeft: showChip ? 4 : 0,
              transform: showChip ? 'translateY(-50%)' : 'translate(-50%, -50%)',
            }}
          >
            <span className="text-[10px] leading-none">×</span>
          </button>
        </div>
      </EdgeLabelRenderer>
    </>
  );
}
