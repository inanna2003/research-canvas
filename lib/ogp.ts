// ページに注入して OGP / favicon / 本文先頭を収集する。
//
// 重要: この関数は chrome.scripting.executeScript の func として渡され、
// ソースが文字列化されてページ側で実行される。そのため外部スコープ（import や
// モジュール変数）を一切参照しない「自己完結した関数」でなければならない。

export interface PageMeta {
  ogDescription?: string;
  ogImage?: string;
  favicon?: string; // URL のまま（data URL 化しない）
  pageText?: string; // DOI 検出用に冒頭の一部のみ
}

export function collectPageMeta(): PageMeta {
  // meta タグの content を取り出す小さなヘルパー（関数内に閉じておく）
  const pickContent = (selector: string): string | undefined => {
    const el = document.querySelector(selector);
    const value = el?.getAttribute('content') ?? undefined;
    return value && value.trim() ? value.trim() : undefined;
  };

  const ogDescription =
    pickContent('meta[property="og:description"]') ??
    pickContent('meta[name="description"]');
  const ogImage = pickContent('meta[property="og:image"]');

  // favicon は <link rel="icon"> の絶対 URL を優先、無ければ /favicon.ico を推測する
  let favicon: string | undefined;
  const iconEl = document.querySelector<HTMLLinkElement>(
    'link[rel~="icon"], link[rel="shortcut icon"]',
  );
  if (iconEl && iconEl.href) {
    favicon = iconEl.href;
  } else {
    favicon = new URL('/favicon.ico', location.origin).href;
  }

  // DOI 検出用に本文テキストの冒頭のみ取得（容量・安全のため 5000 文字まで）
  const pageText = (document.body?.innerText ?? '').slice(0, 5000);

  return { ogDescription, ogImage, favicon, pageText };
}
