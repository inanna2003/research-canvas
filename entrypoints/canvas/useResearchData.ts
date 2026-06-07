// chrome.storage.local を読み込み、変更を購読して常に最新状態を返すフック。
import { useEffect, useState } from 'react';
import type { LocalStorage } from '@/types';
import { loadLocal } from '@/lib/storage';

export function useResearchData(): LocalStorage | null {
  const [state, setState] = useState<LocalStorage | null>(null);

  useEffect(() => {
    let active = true;
    const refresh = () => {
      void loadLocal().then((next) => {
        if (active) setState(next);
      });
    };
    refresh();

    // 他タブや Service Worker による変更を反映する
    const onChanged = (
      _changes: Record<string, chrome.storage.StorageChange>,
      areaName: string,
    ) => {
      if (areaName === 'local') refresh();
    };
    chrome.storage.onChanged.addListener(onChanged);

    return () => {
      active = false;
      chrome.storage.onChanged.removeListener(onChanged);
    };
  }, []);

  return state;
}
