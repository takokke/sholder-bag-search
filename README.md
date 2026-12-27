# ぜんぶ入る、かわいい革バッグ。

楽天市場とYahoo!ショッピングを横断して、可愛くて大容量のレザーショルダーバッグを探すNext.jsアプリです。

- 商品説明の寸法から容量（L）を計算し、「大容量」と書いてあっても小さいものは除外
- 本革／合皮／要確認を判定、A4・ノートPCの収納可否を読み取り
- かわいさ（リボン・巾着・まるい形など）、色、素材、予算で絞り込み。条件はURLに残るので共有可能
- お気に入りはブラウザ内（localStorage）に保存

## 動かす

```sh
npm install
cp .env.example .env.local   # APIキーを記入
npm run dev
```

`npm test` で判定ロジックのテスト、`npm run typecheck` で型チェックを実行します。

## APIキー（無料）

片方だけでも動きます。未設定でも画面は開き、各モールの検索ページへのリンクを表示します。

| 環境変数 | 取得元 |
| --- | --- |
| `RAKUTEN_APPLICATION_ID` / `RAKUTEN_ACCESS_KEY` | [楽天ウェブサービス](https://webservice.rakuten.co.jp/)でアプリを登録 |
| `YAHOO_CLIENT_ID` | [Yahoo!デベロッパーネットワーク](https://developer.yahoo.co.jp/)でアプリを登録 |
| `APP_URL`（任意） | 楽天の「許可されたWebサイト」に登録したURL。独自ドメインを使う場合などに指定 |

楽天は登録済みサイトからのアクセスかどうかを確認するため、公開URLをアプリ設定の「許可されたWebサイト」に登録してください。

## Vercelに公開

1. VercelでこのリポジトリをImport（設定は自動検出）
2. Settings → Environment Variables に上のキーを登録
3. Redeploy

検索結果は10分間キャッシュし、APIの呼び出し回数を抑えています。
