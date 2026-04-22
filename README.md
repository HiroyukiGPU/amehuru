# 何秒後に雨ふる？

GitHub Pagesで公開できる、静的な雨カウントダウンサイトです。  
入力した都市名または現在地から、次に雨が降り始めるまでの残り秒数を表示します。

## 使っているAPI

- Open-Meteo Geocoding API
- Open-Meteo Forecast API（`hourly=precipitation`）

## ローカル確認

`index.html` をブラウザで開くだけで動きます。  
（現在地機能はHTTPSまたはlocalhostでの動作が必要です）

## GitHub Pagesで公開

1. このリポジトリをGitHubへpush
2. GitHubの `Settings > Pages` を開く
3. `Deploy from a branch` を選択
4. Branchを `main` / Folderを `/ (root)` にして保存
5. 数分後に公開URLが発行されます

## 注意

- カウントダウンは1時間単位予報を元にした目安です。
- API仕様や予報更新タイミングで表示が変わることがあります。
