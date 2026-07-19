# 饮见

喝过，才算数。饮见是一个本地优先的饮料记录、发现与排行榜网站，不登录也能建立自己的口味地图。

![饮见桌面端预览](docs/preview-desktop.png)

## 现在能做什么

- 内置 487 个配方级产品、85 个常见品牌，包含东方树叶 10 款与农夫山泉体系 71 款。
- 按品牌、口味、系列和别名搜索；支持品类筛选与品牌专题。
- 用相机扫条码、输入条码或手动建档；未知条码可查询 Open Food Facts 后人工确认。
- 以毫升、重量或杯型记录饮用量，估算糖与咖啡因，附评分、温度和备注。
- 浏览器 IndexedDB 保存饮用记录、自建饮料、每日 Call 和个人偏好。
- 自动生成个人榜、连续记录、7 天趋势、口味画像和东方树叶全图鉴。
- 每日 3 票匿名打 Call；配置 Supabase 后显示真实跨设备社区榜。
- 可安装 PWA，支持 JSON 备份与跨浏览器恢复。

## 隐私边界

个人饮用明细默认只存在当前浏览器。清理站点数据或使用隐私模式仍可能导致丢失，因此“我的”页面提供 JSON 导出与恢复。

公开榜后端只接收稳定饮料 ID 和匿名设备 ID；数据库仅保存设备 ID 的 SHA-256 摘要，不上传昵称、备注、饮用时间、饮用量或个人评分。未配置后端时，页面会明确标注“社区预览榜”，不会伪装成实时用户数据。

## 本地开发

需要 Node.js 22+ 与 pnpm 11。

```bash
pnpm install
pnpm dev
```

打开 `http://localhost:5173`。相机扫码在生产环境需要 HTTPS，本地 `localhost` 可直接调试。

```bash
pnpm lint
pnpm test
pnpm build
```

## 部署

### Vercel

把仓库导入 Vercel 即可，框架会识别为 Vite。也可以运行：

```bash
pnpm deploy:vercel
```

### Cloudflare Workers

`wrangler.jsonc` 已配置静态资源与 SPA 回退：

```bash
pnpm deploy:cloudflare
```

两种平台都使用同一份 `dist` 构建，不需要改业务代码。

## 启用真实社区榜

1. 创建 Supabase 项目。
2. 在 SQL Editor 执行 [`supabase/schema.sql`](supabase/schema.sql)。
3. 复制 `.env.example` 为 `.env.local`，填写 `VITE_SUPABASE_URL` 与 `VITE_SUPABASE_ANON_KEY`。
4. 在 Vercel 或 Cloudflare 项目设置中配置同名构建变量并重新部署。

完整权限和防刷边界见 [社区后端说明](docs/COMMUNITY_BACKEND.md)。

## 技术结构

| 层 | 方案 |
| --- | --- |
| Web | React 19、TypeScript、Vite 7 |
| 动效 | Motion，支持减少动态效果偏好 |
| 本地数据 | IndexedDB (`idb-keyval`) |
| 扫码 | ZXing Browser + Open Food Facts 回退 |
| 离线 | Vite PWA / Workbox |
| 社区榜 | 可选 Supabase RPC + RLS |
| 部署 | Vercel 或 Cloudflare Workers Static Assets |
| 质量 | ESLint、Vitest、TypeScript、GitHub Actions |

目录数据口径与维护约束见 [DATA_POLICY.md](docs/DATA_POLICY.md)。品牌名称和商标归各自权利人所有，项目内包装视觉为原创抽象插画。

## 路线图

- 增加经实物核验的包装条码与营养标签来源。
- 为社区新增候选饮料审核和 Product/SKU 合并流程。
- 增加本地数据合并导入、撤销删除和可选跨设备同步。
- 增加更严格的社区榜抗刷、样本量与贝叶斯平滑展示。

MIT License
