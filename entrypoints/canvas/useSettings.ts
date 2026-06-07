// 設定（chrome.storage.sync）を読み込み、変更を購読して返すフック。
import { useEffect, useState } from 'react';
import type { Settings } from '@/types';
import { DEFAULT_SETTINGS, loadSettings } from '@/lib/storage';

export function useSettings(): Settings {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);

  useEffect(() => {
    let active = true;
    const refresh = () => {
      void loadSettings().then((next) => {
        if (active) setSettings(next);
      });
    };
    refresh();

    const onChanged = (
      _changes: Record<string, chrome.storage.StorageChange>,
      areaName: string,
    ) => {
      if (areaName === 'sync') refresh();
    };
    chrome.storage.onChanged.addListener(onChanged);

    return () => {
      active = false;
      chrome.storage.onChanged.removeListener(onChanged);
    };
  }, []);

  return settings;
}
