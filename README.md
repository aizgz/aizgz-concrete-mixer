# AIZGZ Machinery Website

AIZGZ Machinery 官网代码仓库。项目由静态 HTML、Vercel Serverless Functions 和 Decap CMS 组成；产品详情页、首页产品卡片和 sitemap 在构建时生成。

## 环境要求

- Node.js 22、23 或 24（不自动升级到下一个主版本）
- npm 10 或更高版本
- Python 3.12（用于图片处理与测试）

## 安装与构建

```bash
npm ci
python -m pip install -r requirements.txt
npm run build
```

`npm run build` 会生成 Tailwind CSS、定制页面和产品详情页，并更新首页产品卡片和 `sitemap.xml`。产品详情页输出到 `products/`、`es/products/`、`ar/products/` 和 `ru/products/`；这些目录属于构建产物，不需要提交到 Git。

## 测试

```bash
python -m unittest discover -s scripts -p 'test_*.py' -v
npm run test:seo
node scripts/test-content-api.js
node scripts/test-oauth.js
```

GitHub Actions 会在 Pull Request 和 `main` 分支更新时安装锁定的 npm 依赖、执行网站构建、检查已提交的 Tailwind CSS，并运行内容 API、OAuth、SEO 和图片处理测试。

## CMS 内容

后台入口：`/admin/`。Decap CMS 配置位于 `admin/config.yml`：

- 产品：`content/products/`
- 视频展厅：`content/videos/`
- 全局设置：`content/settings/general.json`
- 上传媒体：`uploads/`

CMS 仅在正式生产网站启用。它使用 GitHub 后端，将内容提交到 `main` 分支。**产品资料、首页设置和图片会由前端内容接口从 GitHub 最新提交读取，无需为普通内容修改重新部署网站。** 内容接口使用短时缓存（约 20 秒），GitHub 暂时不可用时会回退到当前部署内的内容，保证目录仍可访问。产品详情页的正文、规格和 SEO 元数据仍在构建时生成；详情页主图会在页面打开时从最新 CMS 内容刷新。

## 图片处理

原始上传图片保留在 `uploads/`。`scripts/convert_images.py` 为 JPEG/PNG 生成 400px、800px 和原尺寸 WebP 版本。Pillow 版本由 `requirements.txt` 固定；图片工作流会先运行测试，再生成或清理 WebP 变体。Tailwind CSS 工作流也可能在 `main` 上提交生成文件。

手动处理图片：

```bash
python -m pip install -r requirements.txt
python -m unittest discover -s scripts -p 'test_*.py' -v
python scripts/convert_images.py
```

## 部署与发布

Vercel 的 Git 自动生产部署已对 `main` 关闭。Pull Request 预览部署用于验收；合并到 `main` 不会自动更新正式网站。

正式发布必须经过单独批准。发布前应确认 CMS 内容提交及图片优化、Tailwind CSS 等相关 GitHub Actions 均已完成，然后部署最终的 `main` 提交，而不是较早的内容提交。不要把“保存 CMS 内容”“合并 PR”和“生产部署”视为同一操作。

`vercel.json` 中的 `outputDirectory: "."` 是当前静态站点和 API 结构所需配置，不应随意更改。
