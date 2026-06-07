// ツールバーポップアップ。
import { useState } from 'react';
import { captureCardFromTab } from '@/lib/capture';
import { t } from '@/lib/i18n';
import { KOFI_URL } from '@/lib/kofi';

type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

export default function App() {
  const [status, setStatus] = useState<SaveStatus>('idle');

  const openCanvas = () => {
    void chrome.tabs.create({ url: chrome.runtime.getURL('canvas.html') });
    window.close();
  };

  const savePage = async () => {
    setStatus('saving');
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tab?.id) {
        setStatus('error');
        return;
      }
      const url = tab.url ?? '';
      const title = tab.title ?? url;
      await captureCardFromTab(tab.id, { url, title });
      setStatus('saved');
    } catch (error) {
      console.warn('page save failed:', error);
      setStatus('error');
    }
  };

  return (
    <div className="flex flex-col gap-3 p-4">
      <div>
        <h1 className="font-display text-lg font-semibold tracking-tight text-ink">
          {t('extensionName')}
        </h1>
      </div>

      <button
        type="button"
        onClick={openCanvas}
        className="w-full rounded-lg bg-accent px-3 py-2.5 text-sm font-medium text-paper-raised shadow-sm transition hover:brightness-110 active:brightness-95"
      >
        {t('popupOpenCanvas')}
      </button>

      <button
        type="button"
        onClick={() => void savePage()}
        disabled={status === 'saving'}
        className="w-full rounded-lg border border-line bg-paper-raised px-3 py-2.5 text-sm font-medium text-ink transition hover:border-accent/40 disabled:opacity-60"
      >
        {status === 'saving' ? t('popupSaving') : t('popupSavePage')}
      </button>

      <p className="min-h-4 text-[11px] leading-relaxed text-ink-soft">
        {status === 'saved' && t('popupSaved')}
        {status === 'error' && t('popupSaveError')}
        {status === 'idle' && t('popupSaveHint')}
        {status === 'saving' && ' '}
      </p>

      {/* Ko-fi（公開向け） */}
      <a
        href={KOFI_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center justify-center gap-2 rounded-full border border-line bg-paper-raised px-3 py-1.5 text-xs font-medium text-ink transition hover:border-[#ff5e5b]/40 hover:text-[#ff5e5b]"
      >
        ☕ {t('popupKofi')}
      </a>
    </div>
  );
}
