# GitHub リリース手順 — ResearchCanvas

GitHub リポジトリ作成から、初回プッシュ、プライバシーポリシー公開、リリースタグ・ビルド添付までの一連の手順です。

前提:
- `git` が使える（バージョン 2.30+ 程度）。
- GitHub アカウントを持っている（なければ <https://github.com/signup> で作成）。
- ローカルに本拡張機能のソース一式と、`research-canvas-publishing.zip` を展開した中身がある。

`gh`（GitHub CLI）が入っていれば一部の手順がコマンド一発で済みます。入っていない場合は Web UI 手順を選んでください。

---

## 0. ローカル作業ディレクトリの準備

`research-canvas-github.zip` を展開した中身が、そのままリポジトリのルートになる構成です。

```bash
unzip ~/Downloads/research-canvas-github.zip -d ~/
cd ~/research-canvas
```

ディレクトリ構成（既に統合済み）:

```
research-canvas/
├── README.md / README.ja.md       ← GitHub README（英/日）
├── LICENSE                        ← MIT
├── PRIVACY_POLICY.md / .ja.md     ← プライバシーポリシー
├── GITHUB_RELEASE_GUIDE.md        ← この手順書
├── .gitignore                     ← node_modules / .output / .wxt 等を除外
├── docs/                          ← 撮影ガイド・提出チェックリスト
├── chrome-web-store/              ← ストア掲載文（リポジトリ参考資料として）
├── images/                        ← バナー・スクショ・SVG ソース
├── entrypoints/ components/ lib/ public/ types/ assets/
├── wxt.config.ts package.json package-lock.json tsconfig.json
└── ...
```

---

## 1. `.gitignore` を確認

`.gitignore` は同梱済みで、以下を追跡対象から除外しています:

```gitignore
node_modules/  .output/  .wxt/  dist/
.DS_Store  Thumbs.db  .vscode/  .idea/
*.log  .env  .env.local
*.zip
```

> `.output/` を無視するのは「ビルド成果物は Releases に添付する」運用にするためです。リリース用 zip もリポジトリには含めません。

---

## 2. README 内のプレースホルダを書き換える

`README.md` と `README.ja.md` の `<your-account>` を実際の GitHub ユーザー名（例: `Inanna2003`）に置換します。

```bash
# Linux/macOS
sed -i.bak 's/<your-account>/Inanna2003/g' README.md README.ja.md
rm README.md.bak README.ja.md.bak

# Windows (PowerShell)
(Get-Content README.md) -replace '<your-account>', 'Inanna2003' | Set-Content README.md
(Get-Content README.ja.md) -replace '<your-account>', 'Inanna2003' | Set-Content README.ja.md
```

---

## 3. Git の初期化と初回コミット

```bash
cd ~/research-canvas

# 初期化（既に git init 済みならスキップ）
git init -b main

# 必要に応じてコミット作者を設定（GitHub の noreply メール推奨）
git config user.name "Inanna2003"
git config user.email "Inanna2003@users.noreply.github.com"
# ↑ ユーザー番号付きの noreply メールは GitHub の Settings → Emails で確認できます

# 念のため、ビルド成果物・node_modules が含まれていないか確認
git status --short | grep -E "(node_modules|\.output|\.wxt)" && \
  echo "⚠ .gitignore を見直してください" || echo "✓ OK"

# ステージング → コミット
git add .
git commit -m "Initial commit: ResearchCanvas v1.0.0"
```

---

## 4. GitHub にリポジトリを作る

### A. `gh` CLI を使う場合（おすすめ）

```bash
# 初回のみ認証
gh auth login   # 画面の案内に従って GitHub にログイン

# リポジトリを作成して、現在のローカルを push まで一気にやる
gh repo create research-canvas \
  --public \
  --source=. \
  --remote=origin \
  --description "Save web pages, PDFs, and academic papers as cards on a visual canvas. Connect them with typed relations." \
  --push
```

これだけで完了します。GitHub 上で確認 → 次節（5）へ。

### B. Web UI を使う場合

1. <https://github.com/new> を開く。
2. **Repository name**: `research-canvas`
3. **Description**: `Save web pages, PDFs, and academic papers as cards on a visual canvas. Connect them with typed relations.`
4. **Public** を選択。
5. 「Add a README」「Add .gitignore」「Choose a license」は **すべてオフ**（ローカルに既にあるため）。
6. *Create repository* をクリック。
7. 表示される *"…or push an existing repository from the command line"* の手順をローカルで実行:

```bash
git remote add origin https://github.com/Inanna2003/research-canvas.git
git branch -M main
git push -u origin main
```

> **HTTPS 認証**: パスワードではなく Personal Access Token（PAT）を要求されます。<https://github.com/settings/tokens> で *Fine-grained token* を作り、リポジトリへの Read/Write 権限を与えてください。SSH 派なら鍵を登録して `git@github.com:Inanna2003/research-canvas.git` を使います。

---

## 5. リポジトリの基本設定

リポジトリページ → **Settings**:

- **General** タブ → *Features*:
  - Issues: **有効** （バグ報告を受けるため）
  - Discussions: 任意
- **General** → *Pull Requests*: 「Allow squash merging」のみ ON が運用しやすい（好み）
- **Default branch**: `main` で OK
- **Topics**（リポジトリトップの「⚙ About」横の歯車から）: `chrome-extension`, `research`, `productivity`, `canvas`, `wxt`, `react`, `pkm`, `notes` などを追加すると検索流入が増えます

---

## 6. プライバシーポリシーを GitHub Pages で公開

Chrome ウェブストアにはプライバシーポリシーの **公開 URL** が必須です。GitHub Pages で `PRIVACY_POLICY.md` を公開するのが最も簡単です。

1. リポジトリ → **Settings** → **Pages**。
2. **Source**: `Deploy from a branch`
3. **Branch**: `main` / `/ (root)`
4. *Save* をクリック。
5. 1〜2 分後にページが生成され、上部に URL が表示される（例: `https://inanna2003.github.io/research-canvas/`）。

`PRIVACY_POLICY.md` は `https://inanna2003.github.io/research-canvas/PRIVACY_POLICY.html` で見られます（GitHub Pages は `.md` を HTML に変換）。

> 日本語版を使いたい場合は `https://inanna2003.github.io/research-canvas/PRIVACY_POLICY.ja.html` を提示。Chrome ウェブストアの言語ごとに別 URL を指定可能。

公開できたら、Chrome ウェブストアの「Privacy policy URL」欄にこの URL を貼り付けます。

---

## 7. バージョンの確認

このパッケージの `package.json` は既に `version: 1.0.0` に設定済みです。

```bash
grep '"version"' package.json
#   "version": "1.0.0",
```

ビルドして manifest にも反映されているか確認:

```bash
npm install   # 初回のみ
npm run build
cat .output/chrome-mv3/manifest.json | grep -o '"version":"[^"]*"'
#   "version":"1.0.0"
```

将来バージョンを上げる場合は `package.json` の `version` を編集すれば、`npm run build` 時に manifest にも反映されます。

---

## 8. リリース用ビルド zip を作る

Chrome ウェブストアにアップロードする zip を作ります。

```bash
cd ~/research-canvas
npm run build

# .output/chrome-mv3/ の中身をルートに含む zip を作る
cd .output
zip -r ../research-canvas-v1.0.0.zip chrome-mv3
cd ..

# 動作確認: zip 内のトップに manifest.json があること
unzip -l research-canvas-v1.0.0.zip | head -5
```

> Chrome ウェブストアは「zip の中の `manifest.json` がトップレベルにあること」を要求します。`research-canvas/manifest.json` のようにフォルダがネストしているとアップロードで弾かれます。`cd .output && zip -r ../foo.zip chrome-mv3` でも `chrome-mv3/manifest.json` 構造になるため、ストアによっては中のフォルダを 1 段はがして zip を作り直す必要があります。最安全策はこちら:

```bash
cd .output/chrome-mv3
zip -r ../../research-canvas-v1.0.0.zip .
cd ../..
unzip -l research-canvas-v1.0.0.zip | head -5
# manifest.json がトップに来ていれば OK
```

---

## 9. タグを切って GitHub Releases に公開

### A. `gh` CLI を使う場合

```bash
# タグを作って push
git tag -a v1.0.0 -m "ResearchCanvas v1.0.0 — initial public release"
git push origin v1.0.0

# Release を作成し、ビルド zip を添付
gh release create v1.0.0 research-canvas-v1.0.0.zip \
  --title "v1.0.0 — initial release" \
  --notes "First public release of ResearchCanvas.

## What's in this release
- Save web pages, PDFs, and academic papers as cards
- Connect cards with typed relations (supports/contradicts/references/pending + custom)
- Multiple projects, groups, color-coding
- Local-first storage (chrome.storage.local)

## Install
- From Chrome Web Store: <store URL here once approved>
- From source: see README.md"
```

### B. Web UI を使う場合

```bash
git tag -a v1.0.0 -m "ResearchCanvas v1.0.0 — initial public release"
git push origin v1.0.0
```

その後:

1. リポジトリページ → **Releases** → *Create a new release*。
2. **Choose a tag**: `v1.0.0` を選択（先ほど push したものが出る）。
3. **Release title**: `v1.0.0 — initial release`
4. **Description**: 上記の Markdown を貼り付け。
5. **Attach binaries**: `research-canvas-v1.0.0.zip` をドラッグ＆ドロップ。
6. *Publish release* をクリック。

> プレリリースの段階で公開動作を確認したい場合は **Set as a pre-release** をチェックして公開します。`v1.0.0-rc1` のようなタグ名にしておくのが慣例。

---

## 10. Chrome ウェブストアへのアップロード

1. <https://chrome.google.com/webstore/devconsole/> へアクセス（開発者アカウント登録料 $5 が初回のみ必要）。
2. **新しいアイテム** → `research-canvas-v1.0.0.zip` をアップロード。
3. 各フィールドを埋める。文面は `chrome-web-store/listing-en.md` と `listing-ja.md` を順にコピペ。
4. プライバシーポリシー URL に手順 6 のページ URL を入れる。
5. スクリーンショット 1〜5 枚（実機撮影、1280×800）と、`images/png/promo-tile-small-440x280.png` をアップロード。
6. **公開** ボタンを押す → Google の審査（通常 1〜数日）。

---

## 11. その後の更新フロー

新バージョンを出すたびに繰り返すフロー:

```bash
# 1. 開発する
git switch -c feature/something
# ... 作業 ...
git commit -am "feat: ..."
git push -u origin feature/something
# PR を出してマージ

# 2. main に戻ってバージョンを上げる
git switch main && git pull
# package.json と wxt.config.ts の version を 1.0.0 → 1.1.0 などに編集
git commit -am "chore: bump version to 1.1.0"
git push

# 3. ビルド → タグ → リリース
npm run build
cd .output/chrome-mv3 && zip -r ../../research-canvas-v1.1.0.zip . && cd ../..
git tag -a v1.1.0 -m "v1.1.0"
git push origin v1.1.0
gh release create v1.1.0 research-canvas-v1.1.0.zip --title "v1.1.0" --notes "..."

# 4. Chrome ウェブストアに新 zip をアップロード（既存アイテムの「パッケージを更新」）
```

セマンティックバージョニング（major.minor.patch）の目安:

- **patch** (1.0.0 → 1.0.1): バグ修正のみ
- **minor** (1.0.0 → 1.1.0): 後方互換な機能追加
- **major** (1.0.0 → 2.0.0): 後方互換のない変更（保存データ形式の破壊的変更など）

---

## トラブルシューティング

**`git push` で `Permission denied (publickey)` と出る**
SSH 鍵が登録されていません。HTTPS+PAT を使うか、<https://github.com/settings/keys> で SSH 公開鍵を登録してください。

**「Package is invalid: Manifest file is missing or unreadable」とストアで出る**
zip 内の `manifest.json` がトップにありません。`cd .output/chrome-mv3 && zip -r ../../foo.zip .` の形で zip を作り直してください。

**`.output/` をうっかりコミットした**
```bash
git rm -r --cached .output
echo ".output/" >> .gitignore
git commit -am "chore: stop tracking .output"
```

**プライバシーポリシー URL が「ページが見つかりません」になる**
GitHub Pages のビルドに数分かかります。`Settings → Pages` の上部に「Your site is live at …」が出るまで待ってください。
