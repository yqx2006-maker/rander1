# 画面有名字 · 渲染图鉴

![画面有名字 · 渲染图鉴](og.jpg)

面向网页游戏开发者的渲染术语图鉴：101 个画面概念、Blender 实渲对照，以及可在浏览器里操作的 WebGL 实验室。

- 图鉴：<https://yqx2006-maker.github.io/rander1/>
- 实验室：<https://yqx2006-maker.github.io/rander1/lab.html>
- 术语分享链接：`https://yqx2006-maker.github.io/rander1/?term=<id>`，例如全局光照为 [`?term=4`](https://yqx2006-maker.github.io/rander1/?term=4)

## 功能

- 101 个渲染术语，含分类、检索、收藏和网页实现建议
- 22 组 Blender 实渲对照；页面展示 `preview/` 压缩图，查看原尺寸和下载时使用 `original/` 原图
- 网页画质实验室：本地 Three.js / WebGL 实时场景，可开关物理材质、环境反射、阴影、表面起伏、色调映射和实例化植被
- 打开术语会写入 `?term=<id>`，详情里可复制本词链接，浏览器前进后退会同步开关详情
- 术语详情可深链到实验室对应区块或参数，例如 `lab.html?opt=shadow#experiment`
- `index.html` 与 `lab.html` 带 Open Graph / Twitter Card，预览图为 `og.jpg`

## 目录

```
index.html          图鉴首页
lab.html            网页画质实验室
og.jpg              社交分享预览图
data.js             101 个术语
examples/           卡片与对照用展示图
preview/            Blender 实渲的压缩预览
original/           Blender 实渲原图
vendor/             本地 Three.js 与 OrbitControls
.github/workflows/pages.yml
```

## 本地运行

这是静态站点，任意静态服务器即可。资源路径都是相对路径，放在 `/rander1/` 子路径下也可以打开。

```bash
python3 -m http.server 8080
```

然后访问 `http://127.0.0.1:8080/`。若要模拟 GitHub Pages 子路径，把仓库放到某个目录的 `rander1/` 下再启动服务器，访问 `http://127.0.0.1:8080/rander1/`。

## 部署

推送到 `main` 后，`.github/workflows/pages.yml` 会通过 GitHub Actions 发布到 GitHub Pages。也可在 Actions 里手动运行该工作流。
