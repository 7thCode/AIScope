# 世論動向可視化 (Public Opinion Visualizer)

Grok APIを使用した感情分析とトレンド可視化を行うElectronアプリケーション

![App Icon](build/icon.png)

## 機能

- 📊 **感情分析**: テキストからポジティブ/ネガティブ/ニュートラルの感情を分析
- 🏷️ **トピック抽出**: 主要なトピックを自動抽出
- 🔑 **キーワード識別**: 重要なキーワードを特定
- 📝 **要約生成**: テキストの簡潔な要約を作成
- 📈 **時系列グラフ**: 感情の推移を視覚化
- 📜 **分析履歴**: 過去の分析結果を保存・参照

## 必要要件

- Node.js 16.x 以上
- npm または yarn
- Grok API キー ([x.ai](https://x.ai)で取得)

## インストール

```bash
# リポジトリをクローン
git clone <repository-url>
cd "AI Scope"

# 依存関係をインストール
npm install
```

## 使い方

### 開発モード

```bash
npm start
```

または、詳細なログを表示する場合:

```bash
npm run dev
```

### 初回設定

1. アプリケーションを起動
2. 「⚙️ 設定」ボタンをクリック
3. Grok API キーを入力して保存

### テキスト分析

1. テキスト入力欄に分析したいテキストを入力
2. 「分析開始」ボタンをクリック
3. 結果が自動的に表示されます

## ビルド（パッケージング）

### 現在のプラットフォーム用にビルド

```bash
npm run build
```

### プラットフォーム別ビルド

```bash
# macOS用
npm run build:mac

# Windows用
npm run build:win

# Linux用
npm run build:linux

# すべてのプラットフォーム用
npm run build:all
```

ビルドされたアプリケーションは `dist/` ディレクトリに出力されます。

### ビルド成果物

- **macOS**: `.dmg` と `.zip` ファイル
- **Windows**: `.exe` (インストーラー) と portable版
- **Linux**: `.AppImage` と `.deb` パッケージ

## アイコンのカスタマイズ

アプリケーションアイコンをカスタマイズする場合は、以下のファイルを `build/` ディレクトリに配置してください:

- **macOS**: `icon.icns` (512x512px以上推奨)
- **Windows**: `icon.ico` (256x256px以上推奨)
- **Linux**: `icon.png` (512x512px以上推奨)

## 技術スタック

- **Electron**: デスクトップアプリケーションフレームワーク
- **Chart.js**: データ可視化ライブラリ
- **Grok API**: AI駆動の感情分析
- **Vanilla JavaScript**: フロントエンド実装

## ライセンス

MIT

## 注意事項

- Grok APIの使用には有効なAPIキーが必要です
- APIキーはローカルストレージに保存されます（より安全な保存方法への移行を推奨）
- API使用量に応じて課金される場合があります
