// Service Worker（イベントドリブン）。
// ・右クリックメニューの登録と保存処理
// ・初回起動時のデフォルトプロジェクト作成
//
// 常駐コンテンツスクリプトは持たない。選択テキスト・URL・タイトルは contextMenus が
// 直接渡し、DOM が必要な収集だけ executeScript で注入する（lib/capture）。
import { captureCardFromTab } from '@/lib/capture';
import { loadLocal } from '@/lib/storage';

const MENU_ID = 'save-to-research-canvas';

export default defineBackground(() => {
  chrome.runtime.onInstalled.addListener(async () => {
    chrome.contextMenus.create({
      id: MENU_ID,
      title: 'ResearchCanvas に保存',
      contexts: ['selection', 'page'],
    });
    // 初回起動時にデフォルトプロジェクトを用意しておく
    await loadLocal();
  });

  chrome.contextMenus.onClicked.addListener(async (info, tab) => {
    if (info.menuItemId !== MENU_ID || !tab?.id) return;
    const url = info.pageUrl ?? tab.url ?? '';
    const title = tab.title ?? url;
    const selectedText = info.selectionText?.trim() || undefined;
    await captureCardFromTab(tab.id, { url, title, selectedText });
    await flashBadge();
  });
});

// 保存完了をツールバーアイコンのバッジで一瞬だけ知らせる（サイレント保存の最小フィードバック）。
async function flashBadge(): Promise<void> {
  await chrome.action.setBadgeText({ text: '+1' });
  await chrome.action.setBadgeBackgroundColor({ color: '#2f7d4f' });
  setTimeout(() => {
    void chrome.action.setBadgeText({ text: '' });
  }, 1500);
}
