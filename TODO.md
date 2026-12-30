# MORPH3D 開發進度

## 參考視覺稿的 RWD 商店首頁
- [x] 以使用者提供的 MORPH3D 視覺稿延用相同圖片與內容素材，建立相符的品牌導覽、英雄主視覺、服務亮點、五步驟流程、應用類別、推薦理由、客戶見證與頁尾；未串接的見證、電子報、配送及付款內容均標明為示意或待確認。
- [x] 頁面須能在桌面、平板與手機流暢使用，並保留原稿的深藍底、青藍霓虹、白色卡片與橘色主要行動按鈕。

## Three.js 互動式 3D Viewer
- [x] Viewer 使用 Three.js 呈現模型，支援使用者旋轉、縮放、平移及重設視角。
- [x] 使用者可載入已選擇上傳的 3D 模型於 Viewer 中檢視，並以相同介面載入範例模型。

## 模型上傳與 Mesh Validation
- [x] 上傳介面支援 STL、OBJ、GLB、3MF、FBX 副檔名，顯示選取檔名、大小、狀態與錯誤提示，並可拖放或按鈕選檔。
- [x] 上傳後檢查檔案格式、尺寸、非空網格、退化三角面、開放邊與非流形邊；將初步結果明確顯示為可列印狀態或警告，並提供模型尺寸、三角面數等檢核資訊。GLB 按 glTF 公尺單位換算，其餘格式按常見毫米慣例推定；此瀏覽器端檢查不取代專業切片軟體的製造前檢核。

## 規格、即時報價與客製項目
- [x] 使用者可選擇列印技術、材料、後處理、尺寸與訂購數量。
- [x] 價格會依模型檢核資訊與選定的製作規格即時重新計算，讓使用者確認模型、材質、尺寸、數量及報價；體積是包圍盒估算，價格標示需人工確認。

## 購物車與結帳介面
- [x] 可將具備客製規格與即時報價的模型加入購物車、修改數量、移除項目及檢視費用摘要；購物車使用 localStorage 還原，並先驗證已保存項目資料。
- [x] 提供購物車至結帳的使用者流程；Shopify 商店串接能力未獲選用，不可假稱已連接正式商店、建立實際訂單或處理付款。當前僅提供不送出資料、不扣款的前端示範結帳。

## Internationalization, USD pricing, and local images
- [x] Support English, Japanese, and Traditional Chinese with persisted locale and localized storefront/viewer copy.
- [x] Display estimates/cart totals in USD and version cart persistence so legacy TWD values are not relabeled as USD.
- [x] Keep the 11 reference crops locally under `client/public/images/`.
- [x] Verify locale switching/persistence logic, local image paths, TypeScript, i18n tests, and static build.
