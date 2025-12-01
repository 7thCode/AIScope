# 開発ガイド

## 環境セットアップ

### 必要な環境
- Node.js (v18以上推奨)
- npm または yarn

### インストール
```bash
npm install
```

### 環境変数の設定
`.env.example`をコピーして`.env`ファイルを作成し、必要なAPIキーを設定します：

```bash
cp .env.example .env
```

`.env`ファイルに以下の情報を設定：
- `GROK_API_KEY`: Grok APIキー
- `BRAVE_API_KEY`: Brave Search APIキー（オプション）

## 実行方法

### 開発モードで実行
```bash
npm run dev
```

通常の実行（ログ出力あり）：
```bash
npm start
```

## デバッグ方法

### VS Codeでのデバッグ

このプロジェクトには3つのデバッグ設定が用意されています：

#### 1. Electron: Main Process
メインプロセス（main.js）のデバッグ
- サイドバーの「実行とデバッグ」から選択
- ブレークポイントを設定してF5キーで実行

#### 2. Electron: Renderer Process
レンダラープロセス（renderer.js）のデバッグ
- まず`Electron: Full Stack`でアプリを起動
- その後、この設定で接続

#### 3. Electron: Full Stack
メインプロセスとレンダラープロセスの両方をデバッグ
- リモートデバッグポート(9223)を有効化
- メインプロセスのデバッグが可能

### Chrome DevToolsでのデバッグ

メインプロセスをChrome DevToolsでデバッグ：
```bash
npm run dev:inspect
```

その後、Chromeで `chrome://inspect` を開いて接続します。

### デバッグモード（詳細ログ付き）
```bash
npm run dev:debug
```

## ビルド・パッケージング

### 開発用パッケージ（インストーラーなし）
```bash
npm run pack
```

### プラットフォーム別ビルド

macOS用：
```bash
npm run build:mac
```

Windows用：
```bash
npm run build:win
```

Linux用：
```bash
npm run build:linux
```

全プラットフォーム：
```bash
npm run build:all
```

### ビルドファイルのクリーンアップ
```bash
npm run clean
```

## プロジェクト構成

```
.
├── main.js              # Electronメインプロセス
├── preload.js          # プリロードスクリプト（IPC通信用）
├── index.html          # アプリのHTML
├── renderer.js         # レンダラープロセス（UI制御）
├── styles.css          # スタイルシート
├── api/
│   ├── grok.js         # Grok API連携
│   └── search.js       # Brave Search API連携
├── build/              # アイコンなどのビルドリソース
└── .vscode/            # VS Code設定
    ├── launch.json     # デバッグ設定
    └── tasks.json      # タスク設定
```

## トラブルシューティング

### アプリが起動しない
1. `node_modules`を削除して再インストール：
   ```bash
   rm -rf node_modules package-lock.json
   npm install
   ```

2. ログを確認：
   ```bash
   npm run dev
   ```

### APIが動作しない
1. `.env`ファイルが正しく設定されているか確認
2. APIキーが有効か確認
3. DevTools（F12）のコンソールでエラーを確認

### ビルドが失敗する
1. `build/`ディレクトリにアイコンファイルがあるか確認
2. クリーンビルドを試す：
   ```bash
   npm run clean
   npm run build
   ```

## VS Codeのタスク

`Cmd+Shift+P` (macOS) または `Ctrl+Shift+P` (Windows/Linux) でコマンドパレットを開き、「Tasks: Run Task」を選択すると以下のタスクが利用できます：

- **Run Electron**: 通常モードで起動
- **Run Electron (Dev Mode)**: 開発モードで起動
- **Build Electron App**: アプリをビルド
- **Clean Build**: ビルドファイルを削除

## 便利な開発ツール

### Electronの開発者ツール
アプリ起動後、`Cmd+Option+I` (macOS) または `Ctrl+Shift+I` (Windows/Linux) で開発者ツールを開けます。

### リロード
開発中は `Cmd+R` (macOS) または `Ctrl+R` (Windows/Linux) でページをリロードできます。
