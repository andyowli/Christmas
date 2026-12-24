<div align="center">
  <font size="40">冬夜灯会 · 维多利亚港</font>
</div>

一座以香港维多利亚港夜景为背景的粒子圣诞树网页。使用 Next.js App Router 与 Tailwind CSS，可静态导出。

## 本地运行

```bash
npm install
npm run dev
```

生产构建：

```bash
npm run build
```

静态文件会输出到 `out/`，可用任意静态服务器打开。

## 两种展示

- **照片模式**：照片挂在树上。访客可通过「我的照片」从本机挑选图片替换，照片只保存在浏览器本地。
- **纯净模式**：收起全部照片，只保留粒子树、光轨、极光与水面倒影。

界面右上角可随时切换这两种模式。
