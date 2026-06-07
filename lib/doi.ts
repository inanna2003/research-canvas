// DOI の検出ロジック。
// Phase 1 では「検出のみ」を行い、Semantic Scholar API 連携は Phase 3 で追加する。

// DOI 文字列（10.xxxx/suffix 形式）にマッチする正規表現
const DOI_PATTERN = /10\.\d{4,}\/[^\s"<>]+/;

// 与えられたテキストから最初に現れる DOI を取り出す。見つからなければ null。
export function detectDoi(text: string): string | null {
  const matched = text.match(DOI_PATTERN);
  if (!matched) return null;
  // URL や文末から紛れ込みやすい区切り記号を末尾から除去する
  return matched[0].replace(/[).,;]+$/, '');
}

// Semantic Scholar から取得した論文メタデータ（Phase 3）。
export interface PaperMetadata {
  title?: string;
  authors?: string[];
  journal?: string;
  year?: number;
  abstract?: string;
  citationCount?: number;
}

// DOI から Semantic Scholar でメタデータを取得する。
// 取得できなければ null を返し、呼び出し側は論文への昇格を見送る
// （DOI 検出の false positive 対策＝実在判定を兼ねる。設計書 §9）。
// API キー不要・100 req/5分のレート制限あり。
export async function fetchPaperMetadata(
  doi: string,
): Promise<PaperMetadata | null> {
  const fields = 'title,abstract,year,venue,citationCount,authors';
  // DOI は path に入れる。スラッシュは残しつつ、? や # 等の特殊文字は安全にエンコードする。
  const safeDoi = encodeURIComponent(doi).replace(/%2F/gi, '/');
  const url = `https://api.semanticscholar.org/graph/v1/paper/DOI:${safeDoi}?fields=${fields}`;

  // ハング対策に 8 秒でタイムアウトする
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) return null; // 404 等は実在しない DOI とみなす
    const data = (await response.json()) as {
      title?: string;
      abstract?: string;
      year?: number;
      venue?: string;
      citationCount?: number;
      authors?: { name?: string }[];
    };
    return {
      title: data.title ?? undefined,
      authors: Array.isArray(data.authors)
        ? data.authors.map((a) => a.name).filter((n): n is string => Boolean(n))
        : undefined,
      journal: data.venue || undefined,
      year: typeof data.year === 'number' ? data.year : undefined,
      abstract: data.abstract ?? undefined,
      citationCount:
        typeof data.citationCount === 'number' ? data.citationCount : undefined,
    };
  } catch (error) {
    // ネットワークエラー／タイムアウト時も昇格しない（カードは web/pdf のまま保存される）
    console.warn('Semantic Scholar の取得に失敗しました:', error);
    return null;
  } finally {
    clearTimeout(timer);
  }
}
