# 马来西亚路名

查全马有名字的路和大道，看大道的起点、终点、收费站和过路费，也能选两个地点算一趟要付多少过路费。

纯静态网页（约 13 MB），没有后端、没有构建步骤，也不需要密钥。要上线的只有 `public/`，做法见 [DEPLOY.md](DEPLOY.md)。

## 在自己电脑上看

```sh
npx wrangler pages dev
```

或者 `python3 -m http.server 8000 -d public`。不能直接双击 html 打开，地图要读旁边的资料文件。

## 资料的日期

上线后资料不会自己更新：

- 道路：Overture Maps 2026-12-16 版
- 过路费（`public/toll.json`）：2026 年 12 月，第一类车；东海岸大道 LPT1 内部大多是推算
- 算路线的路网（`public/route.txt`）：同一版 Overture Maps，第一次打开「算过路费」才载入

`route.txt` 用 `toll.json` 里收费站的先后次序来认收费站，改 `toll.json` 时可以改价钱，不要改次序。改完用 `node scripts/check-trips.mjs` 核对。

`public/names.txt` 和 `public/t/` 的行数互相对应，更新时要一起换。

## 授权

资料来自别人，公开时必须保留网页里的「数据来源」文字。详细见 [DATA-LICENSES.md](DATA-LICENSES.md)。
