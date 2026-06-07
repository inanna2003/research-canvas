// 関係性（Relation）の既定定義・線種ヘルパー・生成ロジック。
// 名前・色・線種、そして「種別そのもの」もユーザーが設定（Settings.relationTypes）で
// 追加・変更できる。ここは初期値とユーティリティ。
import type { DashStyle, Relation, RelationStyle, RelationType } from '@/types';

// 既定の関係種別（設計書 §5-3）。配列順がそのまま表示順になる。
export const DEFAULT_RELATION_TYPES: RelationStyle[] = [
  { id: 'support', label: '裏付け', color: '#2f7d4f', dash: 'solid', arrowStart: 'none', arrowEnd: 'arrowclosed' },
  { id: 'contradict', label: '反証', color: '#c2452e', dash: 'dashed', arrowStart: 'none', arrowEnd: 'arrowclosed' },
  { id: 'reference', label: '参照', color: '#2f6db5', dash: 'dashed', arrowStart: 'none', arrowEnd: 'arrow' },
  { id: 'pending', label: '要検討', color: '#c79212', dash: 'dotted', arrowStart: 'none', arrowEnd: 'circle' },
];

// 種別が削除済み等で見つからないときのフォールバック表示。
export const FALLBACK_RELATION_STYLE: RelationStyle = {
  id: '_fallback',
  label: '関係',
  color: '#8a5a2b',
  dash: 'solid',
  arrowStart: 'none',
  arrowEnd: 'arrowclosed',
};

// 線種を SVG の stroke-dasharray に変換する。実線は undefined。
export function dashArray(dash: DashStyle): string | undefined {
  if (dash === 'dashed') return '6 4';
  if (dash === 'dotted') return '1 6';
  return undefined;
}

// 種別リストから id で見た目を引く。
export function findRelationStyle(
  types: RelationStyle[],
  id: RelationType,
): RelationStyle {
  return types.find((t) => t.id === id) ?? FALLBACK_RELATION_STYLE;
}

// 新規 Relation を生成する純粋関数。
export function createRelation(
  source: string,
  target: string,
  type: RelationType,
): Relation {
  return { id: crypto.randomUUID(), source, target, type };
}
