# 人臉馬賽克工具

## 功能簡介

- 上傳圖片（支援 jpg/png/jpeg/bmp/gif）
- 一鍵自動偵測人臉並加上馬賽克
- 點擊馬賽克區塊可取消該區塊的馬賽克
- 匯出處理後的圖片

## 使用方式

1. 安裝依賴套件

   ```
   npm install
   ```
2. 啟動專案

   ```
   npm start
   ```
3. 開啟瀏覽器進入 `http://localhost:4200`

   - 點擊「選擇圖片」上傳圖片
   - 點擊「自動馬賽克」進行人臉偵測與馬賽克
   - 點擊馬賽克區塊可取消該區塊的馬賽克
   - 點擊「匯出圖片」下載處理後的圖片

## 技術棧

- Angular 17+
- face-api.js
- canvas
- @tensorflow/tfjs-node

## 注意事項

- 請將 face-api.js 的模型檔案放置於 `/assets/models` 目錄下
- 僅於現有檔案（.ts/.html/.scss）實作
