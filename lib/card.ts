// 収集した生情報からカードを構築する純粋関数。
import type { Card, CardType } from '@/types';
import { detectDoi } from '@/lib/doi';
import type { PageMeta } from '@/lib/ogp';

export interface BuildCardInput {
  url: string;
  title: string;
  selectedText?: string;
  meta?: PageMeta;
}

// 選択テキストはストレージ肥大を避けるため上限でカットする
const MAX_SELECTED_TEXT = 8000;

// カードを構築する。副作用は持たず、入力から決定論的に Card を返す。
export function buildCard(input: BuildCardInput): Card {
  const { url, title, selectedText, meta } = input;

  // URL から DOI を探し、無ければ本文先頭から探す（Phase 1 は検出のみ・保存だけ行う）
  const doi =
    detectDoi(url) ?? (meta?.pageText ? detectDoi(meta.pageText) : null);

  return {
    id: crypto.randomUUID(),
    type: inferCardType(url),
    url,
    title: title || url,
    favicon: meta?.favicon,
    selectedText: selectedText ? selectedText.slice(0, MAX_SELECTED_TEXT) : undefined,
    ogDescription: meta?.ogDescription,
    ogImage: meta?.ogImage,
    doi: doi ?? undefined,
    savedAt: new Date().toISOString(),
  };
}

// URL の拡張子からカード種別を推定する。
// DOI が取れても 'paper' への昇格は Semantic Scholar 取得後（Phase 3）に行うため、
// Phase 1 では 'web' か 'pdf' のいずれかになる。
function inferCardType(url: string): CardType {
  return /\.pdf($|[?#])/i.test(url) ? 'pdf' : 'web';
}
