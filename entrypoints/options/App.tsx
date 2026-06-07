// options ページ（chrome://extensions の「拡張機能のオプション」から開いたとき用）。
// 中身はキャンバス内インラインと同じ設定パネルを共用する。
import { SettingsPanel } from '@/components/settings/SettingsPanel';

export default function App() {
  return <SettingsPanel />;
}
