<div align="center">
  <h1>冬夜灯会 · 维多利亚港</h1>
</div>

<div>
  <p>
    一座以香港维多利亚港夜景为背景的粒子圣诞树网页。使用 Next.js App Router 、Three.js 与 Tailwind CSS，可静态导出。
    可以播放音乐，编写心愿祝福，也能添加自己的照片(最多8张)，有照片的同时，可以在纯净模式和照片模式之间切换。在圣诞节来临之际，给你带来一丝丝氛围感。
  </p>
</div>
<img width="3792" height="1798" alt="image" src="https://github.com/user-attachments/assets/c194547d-d3e0-425f-9888-e6cc622509fd" />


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
