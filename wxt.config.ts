import { defineConfig } from 'wxt';
import tailwindcss from '@tailwindcss/vite';

// WXT 設定。
// entrypoints/canvas は通常の拡張ページ（canvas.html）として出力し、ポップアップから開く。
// entrypoints/popup → action.default_popup、entrypoints/options → options_ui を自動付与。
// 権限は activeTab + contextMenus + scripting + storage に絞り、<all_urls> は要求しない。
export default defineConfig({
  modules: ['@wxt-dev/module-react'],
  manifest: {
    name: '__MSG_extensionName__',
    description: '__MSG_extensionDescription__',
    default_locale: 'en',
    action: { default_title: '__MSG_extensionName__' },
    permissions: ['activeTab', 'contextMenus', 'scripting', 'storage'],
    // 論文メタ取得（Semantic Scholar）用。スコープを当該APIに限定（<all_urls>は使わない）
    host_permissions: ['https://api.semanticscholar.org/*'],
  },
  vite: () => ({
    plugins: [tailwindcss()],
  }),
});
