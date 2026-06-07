// PDF カードの表示（設計書 §5-5）。設定 pdfOpenMode に従い別タブ / PiP で開く。
import type { Card } from '@/types';
import { loadSettings } from '@/lib/storage';

// Document Picture-in-Picture は型定義が標準に無いため最小限だけ宣言する。
interface DocumentPipApi {
  requestWindow(options?: { width?: number; height?: number }): Promise<Window>;
}

function getDocumentPip(): DocumentPipApi | undefined {
  return (window as unknown as { documentPictureInPicture?: DocumentPipApi })
    .documentPictureInPicture;
}

// 設定に応じて PDF を開く。クリック（ユーザー操作）から呼ぶこと（PiP の制約）。
export async function openPdf(card: Card): Promise<void> {
  const settings = await loadSettings();
  const pip = getDocumentPip();

  if (settings.pdfOpenMode === 'pip' && pip) {
    try {
      await openInPip(pip, card.url);
      return;
    } catch (error) {
      // PiP が拒否された場合は別タブにフォールバックする
      console.warn('PiP 表示に失敗したため別タブで開きます:', error);
    }
  }
  await chrome.tabs.create({ url: card.url });
}

// Document PiP ウィンドウに iframe で PDF を読み込む。
async function openInPip(pip: DocumentPipApi, url: string): Promise<void> {
  const win = await pip.requestWindow({ width: 820, height: 1040 });
  const doc = win.document;
  // iframe の height:100% を効かせるため、祖先（html/body）に高さを与える
  doc.documentElement.style.height = '100%';
  doc.body.style.height = '100%';
  doc.body.style.margin = '0';
  doc.body.style.display = 'flex';

  const iframe = doc.createElement('iframe');
  iframe.src = url;
  iframe.style.flex = '1 1 auto';
  iframe.style.width = '100%';
  iframe.style.height = '100%';
  iframe.style.border = '0';
  doc.body.appendChild(iframe);
}
