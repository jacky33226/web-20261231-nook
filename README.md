# Nook · 台北找房

原編號 05 房地產買賣租屋平台｜[展示站](https://jacky33226.github.io/web-20261231-nook/) · [單一房源](https://jacky33226.github.io/web-20261231-nook/#home/1)

18 間虛構房源，10 租、8 售。繁中、英文、日文可在右上角切換。純靜態 HTML、CSS、JavaScript，不需金鑰、帳號、外部圖磚或建置步驟。

## 使用方式

1. 切換租買，搜尋行政區、捷運站或房名。可用任一語言查詢，支援卡片上的完整站名及簡稱。依區域、價格、房數、坪數、步行時間、陽台、車位與寵物條件縮小範圍。價格欄輸入完整新臺幣整數，最多九位，可留空一側。租金按月，買房顯示總價。買房篩選以萬為單位時最多顯示四位小數，精確到元。手機上點選已打勾的價格按鈕即可查看完整金額。切換租買時清除價格上下限。
2. 桌機選取地圖的價格標記或卡片，手機和平板從列表切到地圖。按加減鍵縮放，放大後可拖曳、觸控捲動或聚焦地圖用方向鍵移動。Tab 聚焦標記或連結，Enter 查看，Esc 關閉。
3. 用愛心收藏。按比較加入最多三間，從頁首開啟比較表。窄螢幕橫向捲動。每坪價格以顯示坪數計算，四捨五入至整元。
4. 在房源內選擇隔天起十四日內的日期及時段。以台北時間為準，四個時段，單間限一筆未來預約，同時段不能另約。可於看房行程改期或取消。頁面每 15 秒及回到分頁時檢查行程，隱藏已開始的預約，等下次成功儲存收藏、比較或行程時才清除過期紀錄。預約僅供模擬，沒有付款或聯絡屋主。

## 範圍與限制

- 地圖為自繪示意，不按比例。區名與站名用於情境展示。照片是室內風格示意，地點、價格和步行時間不可作為交易或導航依據。
- 語言、收藏、比較與行程存於同瀏覽器同來源的 localStorage，使用本站專屬前綴。清除網站資料會移除紀錄。搜尋、排序、篩選與尚未確認的表單只保留在當次操作中。未收集個資，不提供登入、跨裝置同步、即時房源或真實訂位。
- 請用現代瀏覽器及 HTTPS 或 localhost。支援 Web Locks 時序列化跨分頁修改，舊瀏覽器無此功能時避免同時操作。若儲存遭拒，恢復權限後重試操作。未實測實體裝置、Safari 或螢幕閱讀器。

## 需求查詢

2026-12-31（台北時間）查詢 Freelancer 三種網站各一件公開發案。原編號 05 已由使用者指定，調查用來決定功能優先順序。

- [房地產物件網站 #40829016](https://www.freelancer.com/projects/web-design/Real-Estate-Listing-Website-Design) 有 186 份提案。委託方要求照片、篩選與地圖／列表切換。Nook 讓地圖價標與清單共用同一組結果和詳情。
- [線上課程市集 #39921243](https://www.freelancer.com/projects/web-development/build-online-course-marketplace-lms) 有 261 份提案，涵蓋課程、影片、測驗與學習進度。
- [活動票務 #40847105](https://www.fi.freelancer.com/projects/full-stack-development/event-ticketing-website-build) 有 316 份提案，重點是座位圖與 QR 票券。
- 數字是查詢時可見的頁面快照，表示個案收到的提案數，不能代表發案量、成交數或全球需求排名。樣本只有三案，平台、預算、上架時間與搜尋快取都可能影響數字。

## 執行與測試

在專案根目錄執行 `python3 -m http.server 49371 --bind 127.0.0.1` 並開啟 http://127.0.0.1:49371/ 。測試另需 Node.js 20+ 及 Google Chrome。另開終端執行下列指令將測試依賴放在暫存目錄。

```sh
deps=$(mktemp -d)
npm install --prefix "$deps" playwright axe-core
export NODE_PATH="$deps/node_modules"
node tests/flow.cjs
node tests/flow.cjs https://jacky33226.github.io/web-20261231-nook/
```

可設定 SCREENSHOTS 為截圖輸出目錄。測試使用獨立的匿名 Chrome 環境，涵蓋 320、390、768、1024、1440 像素三語瀏覽、操作及重載，另測錯誤價格、空結果、比較上限、跨頁競爭、過期操作、模擬額度失敗、無效連結與部分畫面 axe。瀏覽器設為美西時區，預約以台北時間計算。

回歸案例包含台北跨午夜、預約前五秒重載、跨頁同步後到期與寫入重試。另以三語比對站名搜尋的卡片和地圖、相差一元的買房上下限，並在 320 × 568 直向模擬畫面逐一點選 18 個房價標記，測試縮放、拖曳及復位。高度很小的橫向畫面可在地圖內捲動查看其餘房源。

## 素材

圖示、品牌符號、地圖為本站自繪 SVG。字型使用系統預設。以下為 [Unsplash License](https://unsplash.com/license) 免費室內照片，轉為 WebP 並移除中繼資料。檔名對應 images 目錄。

- 0.webp [@minhphamdesign](https://unsplash.com/photos/a-living-room-filled-with-furniture-and-a-large-window-OtXADkUh3-I)
- 1.webp [@studio_archifiction](https://unsplash.com/photos/modern-living-room-with-large-windows-and-plants-lla3HZ5Sgm8)
- 2.webp [@huynguyen_pch](https://unsplash.com/photos/living-room-with-television-and-armchair-AB-q9lwCVv8)
- 3.webp [@dada_design](https://unsplash.com/photos/a-living-room-with-a-couch-and-a-table-9KGB4HspwsM)
- 4.webp [@maverickframe](https://unsplash.com/photos/spacious-modern-living-room-with-neutral-decor-and-large-windows-r_mDJZWfFHY)
- 5.webp [@aalolens](https://unsplash.com/photos/modern-living-room-with-sectional-sofa-and-large-window-yxO8YG082v8)
- 6.webp [@adryan_studio](https://unsplash.com/photos/modern-bedroom-with-a-large-bed-and-minimalist-decor-rNVWjHxdYjg)
- 7.webp [@jsnbrsc](https://unsplash.com/photos/brown-staircase-UV81E0oXXWQ)
- 8.webp [@naomish](https://unsplash.com/photos/gray-steel-3-door-refrigerator-near-modular-kitchen-MP0bgaS_d1c)
- 9.webp [@mahmoud_azmy](https://unsplash.com/photos/a-bed-in-a-room-MPd1Vcdvg1w)
- 10.webp [@rooke](https://unsplash.com/photos/gray-2-seat-sofa-near-brown-wooden-coffee-table-77JACslA8G0)
- 11.webp [@rpnickson](https://unsplash.com/photos/gray-padded-chaise-couch-beside-window-rEJxpBskj3Q)
- 12.webp [@joaoqmacedo](https://unsplash.com/photos/a-living-room-filled-with-furniture-and-a-flat-screen-tv-0DcJc1RexJk)
- 13.webp [@___atmos](https://unsplash.com/photos/modern-living-room-with-large-windows-overlooking-nature-aDtv0uDomA0)
- 14.webp [@spacejoy](https://unsplash.com/photos/a-living-room-with-a-green-couch-and-a-coffee-table-0JGRXomKXSw)
- 15.webp [@spacejoy](https://unsplash.com/photos/white-and-gray-sofa-chair-near-window-Kh4tedFdHz4)
- 16.webp [@itsbilalmn](https://unsplash.com/photos/a-living-room-filled-with-furniture-and-a-painting-on-the-wall-mGI8b4KFoFM)
- 17.webp [@tspoonphoto](https://unsplash.com/photos/white-round-table-with-2-chairs-fpKrFJUiPA8)
