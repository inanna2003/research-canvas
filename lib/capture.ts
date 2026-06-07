// タブからカードを生成して道具箱に追加する共通処理。
// 右クリック保存（background）とポップアップのページ全体保存の両方から使う。
import type { Card } from '@/types';
import { buildCard } from './card';
import { fetchPaperMetadata } from './doi';
import { collectPageMeta, type PageMeta } from './ogp';
import { addCardToToolbox } from './storage';

export async function captureCardFromTab(
  tabId: number,
  info: { url: string; title: string; selectedText?: string },
): Promise<Card> {
  // OGP / favicon / 本文を activeTab の下でその場収集（注入不可ページではメタ無しで続行）
  let meta: PageMeta | undefined;
  try {
    const [injection] = await chrome.scripting.executeScript({
      target: { tabId },
      func: collectPageMeta,
    });
    meta = injection?.result ?? undefined;
  } catch (error) {
    console.warn('ページ情報の収集に失敗しました。メタ無しで保存します:', error);
  }

  const card = buildCard({
    url: info.url,
    title: info.title,
    selectedText: info.selectedText,
    meta,
  });

  // DOI を検出していれば Semantic Scholar で実在確認しつつ取得し、論文カードに昇格する。
  if (card.doi) {
    const paper = await fetchPaperMetadata(card.doi);
    if (paper) {
      card.type = 'paper';
      card.title = paper.title ?? card.title;
      card.authors = paper.authors;
      card.journal = paper.journal;
      card.year = paper.year;
      card.abstract = paper.abstract;
      card.citationCount = paper.citationCount;
    }
  }

  await addCardToToolbox(card);
  return card;
}
