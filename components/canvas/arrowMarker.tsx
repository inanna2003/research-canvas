// 終点マーカー（矢印）の共有定義。エッジ本体と設定プレビューの両方で使う。
// SVG <marker> を返すので、呼び出し側で <defs> 内に置くこと。
import type { ArrowStyle } from '@/types';

export const ARROW_OPTIONS: { value: ArrowStyle; label: string }[] = [
  { value: 'arrowclosed', label: '矢印（塗り）' },
  { value: 'arrow', label: '矢印（線）' },
  { value: 'circle', label: '丸' },
  { value: 'diamond', label: 'ひし形' },
  { value: 'none', label: 'なし' },
];

export function ArrowMarkerDef({
  id,
  arrow,
  color,
}: {
  id: string;
  arrow: ArrowStyle;
  color: string;
}) {
  if (arrow === 'none') return null;
  // userSpaceOnUse で線幅に依らず一定サイズ。
  // orient=auto-start-reverse なら、終点では順方向・始点では反対向きに自動回転するので
  // 同じ marker 定義を markerStart / markerEnd 両方で使い回せる。
  const common = {
    id,
    markerUnits: 'userSpaceOnUse' as const,
    orient: 'auto-start-reverse' as const,
  };
  switch (arrow) {
    case 'arrowclosed':
      return (
        <marker {...common} markerWidth={12} markerHeight={12} refX={9} refY={5}>
          <path d="M0,0 L10,5 L0,10 z" fill={color} />
        </marker>
      );
    case 'arrow':
      return (
        <marker {...common} markerWidth={12} markerHeight={12} refX={8} refY={5}>
          <path
            d="M1,1 L9,5 L1,9"
            fill="none"
            stroke={color}
            strokeWidth={1.8}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </marker>
      );
    case 'circle':
      return (
        <marker {...common} markerWidth={10} markerHeight={10} refX={5} refY={5}>
          <circle cx={5} cy={5} r={3.6} fill={color} />
        </marker>
      );
    case 'diamond':
      return (
        <marker {...common} markerWidth={12} markerHeight={12} refX={5} refY={5}>
          <path d="M5,0 L10,5 L5,10 L0,5 z" fill={color} />
        </marker>
      );
    default:
      return null;
  }
}
