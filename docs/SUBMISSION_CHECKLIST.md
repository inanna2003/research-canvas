# Chrome Web Store Submission Checklist

> 公開申請の前にこのチェックリストを上から順に確認してください。

## 1. 拡張機能パッケージ

- [ ] `npx wxt build` で生成された `.output/chrome-mv3/` を zip 化（ルート直下に `manifest.json` が来る形）。
- [ ] zip ファイル名は `research-canvas-build.zip` でよい。
- [ ] manifest 内の `default_locale: "en"`、`name: "__MSG_extensionName__"`、`description: "__MSG_extensionDescription__"` を確認。
- [ ] `_locales/en/messages.json` と `_locales/ja/messages.json` が同梱されていることを確認。
- [ ] `version` を意味のある数値（例: `1.0.0`）に上げる（`wxt.config.ts` の `manifest.version` または `package.json`）。

## 2. ストア掲載文

- [ ] **英語**: `chrome-web-store/listing-en.md` の各セクションを対応フィールドへ貼り付け。
- [ ] **日本語**: `chrome-web-store/listing-ja.md` の各セクションを対応フィールドへ貼り付け。
- [ ] 短い説明が **132 文字以内** に収まっていることを再確認。

## 3. アイコン・販促画像

- [ ] 拡張機能アイコン（16/32/48/128 px）は同梱済み（`research-canvas/public/icon/`）。
- [ ] **小サイズの宣伝タイル 440×280**: `images/promo-tile-small-440x280.png` をアップロード。
- [ ] **マーキー画像 1400×560**: `images/promo-tile-marquee-1400x560.png`（任意）。
- [ ] スクリーンショット **1〜5 枚 (1280×800 推奨)**: 実機から撮影（`docs/SCREENSHOTS_GUIDE.md` 参照）。

## 4. 権限の正当化

- [ ] activeTab / contextMenus / scripting / storage / host(https://api.semanticscholar.org/*) を `listing-{en,ja}.md` の「Permission justifications」欄に従って入力。
- [ ] 「Remote code」: いいえ（同梱コードのみ）。
- [ ] 「Single purpose」: `listing-{en,ja}.md` の該当文を貼り付け。

## 5. プライバシー

- [ ] `PRIVACY_POLICY.md` および `PRIVACY_POLICY.ja.md` を公開可能な URL に掲載（GitHub Pages、リポジトリの raw URL、個人サイト等）。
- [ ] 「Privacy policy URL」フィールドにその URL を入力。
- [ ] 「Data usage disclosures」のチェックを `listing-{en,ja}.md` に従って入れる（すべて No）。
- [ ] 認証 3 項目（販売しない／単一目的外で使わない／信用判定に使わない）にチェック。

## 6. 公開設定

- [ ] 公開地域: 全世界 推奨（言語別で en/ja の両方を登録するので、日本語圏でも英語圏でも検索ヒットする）。
- [ ] 公開可視性: 「公開」/「限定公開」/「非公開」のいずれかを選択（初回は「限定公開」で動作確認するのが安全）。
- [ ] カテゴリ: 「仕事効率化（Productivity）」。
- [ ] 「Mature content」: いいえ。

## 7. リリース後

- [ ] ストア URL を GitHub の README に追記。
- [ ] リリースタグ (`v1.0.0` 等) を切って GitHub Releases に build zip を添付。
- [ ] 必要に応じて Ko-fi の自己紹介に拡張機能リンクを追加。
