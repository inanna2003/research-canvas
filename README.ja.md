<p align="center">
  <img src="images/banner.png" alt="ResearchCanvas" width="100%"/>
</p>

<p align="center">
  <strong>読んだものを集める。考えたことを線でつなぐ。</strong><br/>
  Web ページ・PDF・学術論文を「カード」としてキャンバスに保存し、関係性で結びつける Chrome 拡張。
</p>

<p align="center">
  <a href="README.md">English</a> ·
  <a href="PRIVACY_POLICY.ja.md">プライバシー</a> ·
  <a href="LICENSE">ライセンス (MIT)</a>
</p>

---

## これは何か

タブバーが読みかけの墓場になり、メモが情報源と切り離されているなら、**ResearchCanvas** はあなたのためのツールです。

すべてブラウザ内で完結する Chrome 拡張で、以下のことができます。

- **保存**: Web ページ・PDF・論文をワンクリックでカード化（右クリック →「ResearchCanvas に保存」でも可）。
- **論文の自動認識**: 保存ページに DOI が含まれていれば、Semantic Scholar からタイトル・著者・誌名・出版年・被引用数を取得。
- **配置**: 自由なキャンバスにカードをドラッグして並べ、グループ化・色分け・メモ追加。
- **関係エッジで結ぶ**: 「裏付け」「反証」「参照」「要検討」など型付き関係。色・線種・矢印を種別ごとに自由設定でき、種類自体も追加可能。
- **プロジェクト管理**: テーマごとに別キャンバス。道具箱は全体で共有。

データはすべて `chrome.storage.local` に保存。外部通信は、DOI を含むページを保存した時の Semantic Scholar への問い合わせのみです。

## スクリーンショット

| キャンバス | 道具箱・ポップアップ | 設定 |
|---|---|---|
| ![Canvas](images/screenshot-1-canvas.png) | ![Popup](images/screenshot-2-popup.png) | ![Settings](images/screenshot-3-settings.png) |

## インストール

> **状況:** Chrome ウェブストアで公開予定 *(リンクは追って掲載)*。

### ソースから

Node.js 20 以上が必要です。

```bash
git clone https://github.com/Inanna2003/research-canvas
cd research-canvas
npm install
npm run build           # 出力: .output/chrome-mv3/
```

`chrome://extensions` →「デベロッパーモード」を ON →「パッケージ化されていない拡張機能を読み込む」→ `.output/chrome-mv3/` を選択。

開発時の自動リロード:

```bash
npm run dev
```

## 動作の仕組み

拡張機能は3つの面で構成されています。

- **ポップアップ** (ツールバーアイコン): キャンバスを開く・現在ページを保存。
- **キャンバスページ** (`canvas.html`): メイン UI（道具箱サイドバー、ドラッグ＆ドロップ配置、関係エッジ、プロジェクト、設定）。
- **バックグラウンドサービスワーカー**: 右クリック「ResearchCanvas に保存」を登録、保存時にアクティブタブをキャプチャ。

ページ取得は `activeTab` + `scripting.executeScript` を使用し、OG タグ・タイトル・本文中の DOI パターンを抽出します。常駐 content script は使わず、`<all_urls>` も要求しません。

データモデル（簡略）:

```
Project { name, placements[], relations[], groups[], viewport }
Card { id, type: web|pdf|paper|note, url, title, ... }
Placement { card, position }
Relation { id, source, target, type }
Group { id, label, color, members[] }
```

## プライバシー

ResearchCanvas は、テレメトリ・解析・アカウント・同期、いずれも行いません。すべてのデータはブラウザ内ローカル保存です。拡張機能が外部に通信するのは、DOI を含むページを保存した時の `api.semanticscholar.org` への問い合わせのみです。

詳しくは [PRIVACY_POLICY.ja.md](PRIVACY_POLICY.ja.md) を参照してください。

## 技術スタック

- [WXT](https://wxt.dev/)（Vite ベースの拡張機能フレームワーク）+ React 18 + TypeScript
- [React Flow / @xyflow/react](https://reactflow.dev/) — キャンバス
- Tailwind CSS v4
- Semantic Scholar 公開 API（キー不要）

## コントリビュート

Issue / PR を歓迎します。大きな変更については、先に Issue で議論させてください。

## ライセンス

[MIT](LICENSE) © Inanna2003
