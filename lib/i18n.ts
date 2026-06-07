// i18n ヘルパー。chrome.i18n.getMessage の薄いラッパー。
// 置換は messages.json の placeholders 機構に従う（$COUNT$ などの大文字 NAME）。
// キーが見つからない場合はキー文字列を返す（開発時の検出用）。
export function t(key: string, substitutions?: string | string[]): string {
  if (typeof chrome === 'undefined' || !chrome.i18n) return key;
  const msg = chrome.i18n.getMessage(key, substitutions);
  return msg || key;
}
