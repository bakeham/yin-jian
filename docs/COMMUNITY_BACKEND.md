# 可选的 Supabase 全站榜

网站默认是纯本地应用。没有配置 Supabase 时，喝过记录、评分和收藏仍只保存在用户自己的浏览器中；`src/lib/community.ts` 会明确返回 `local-demo`，并且不会发送任何网络请求。

## 启用步骤

1. 创建一个 Supabase 项目，在 SQL Editor 中完整执行 [`supabase/schema.sql`](../supabase/schema.sql)。
2. 在本地 `.env.local`、Vercel 项目环境变量或 Cloudflare 构建环境变量中加入：

   ```bash
   VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
   VITE_SUPABASE_ANON_KEY=YOUR_PUBLISHABLE_OR_ANON_KEY
   ```

3. 重新构建并部署。Vite 会在构建时读取这两个变量；不要把 `service_role` key 放进任何 `VITE_` 变量。

两个变量必须同时存在才会联网。可用 `getCommunityBackendStatus()` 在界面上区分真实全站榜与本地演示榜。

## 前端接口

```ts
import {
  castCommunityCall,
  fetchCommunityLeaderboard,
} from "./lib/community";

const board = await fetchCommunityLeaderboard(100);

const result = await castCommunityCall({
  drinkId: "nongfu-oriental-leaf-jasmine-500ml",
  deviceId: localStorage.getItem("community-device-id") ?? crypto.randomUUID(),
});
```

生产代码应在首次生成 `crypto.randomUUID()` 后立即把它写入 localStorage，并在后续调用中复用。它应当是随机、不含邮箱或手机号的应用专用 ID。

接口返回判别字段 `mode`：

- `supabase`：请求已发送到全站榜。
- `local-demo`：没有配置后端；榜单返回空数组，应援返回 `accepted: false`，且没有网络请求。

`castCommunityCall` 的 `accepted` 表示本次新增了一票；同一浏览器在中国时区的同一天再次为同一饮料应援时，返回 `alreadyCalledToday: true`。同一浏览器每天可以分别支持不同饮料。

榜单字段含义：

| 字段 | 含义 |
| --- | --- |
| `drinkId` | 与静态饮料目录关联的稳定 ID |
| `callCount` | 历史有效应援票总数 |
| `supporterCount` | 历史匿名设备去重数 |
| `trend` | 最近 7 天票数减去此前 7 天票数，可为负数 |

## 数据与安全边界

全站后端只接收一次公开应援所必需的 `drinkId` 和随机 `deviceId`。它不会接收或保存用户喝过哪些饮料、个人评分、收藏、搜索记录、昵称或联系方式。数据库只持久化 `deviceId` 的带应用命名空间 SHA-256 摘要，不保存原值。

`community_calls` 已启用 RLS，且 `anon`/`authenticated` 无法直接读写表；它们只能执行两个参数受限的 `SECURITY DEFINER` RPC。数据库唯一约束负责原子地实现“每设备、每饮料、每日最多一票”，并发点击也不会重复计票。

匿名设备 ID 不是登录身份，因此无法彻底阻止清除浏览器数据、脚本生成大量新 ID 等刷票行为。正式活动建议再在 Supabase/API 前增加 Cloudflare Turnstile、IP/ASN 速率限制或账号认证；匿名 key 出现在前端是 Supabase 的正常用法，但 `service_role` key 必须只留在可信服务端。

## RPC 契约

客户端直接调用 Supabase PostgREST：

- `community_leaderboard(p_limit)`：最多返回 500 行 `drink_id/call_count/supporter_count/trend`。
- `cast_community_call(p_drink_id, p_device_id)`：返回计票状态以及该饮料更新后的同一组榜单字段。

已配置后端发生超时、HTTP 错误或返回格式不正确时，客户端会抛出 `CommunityBackendError`，以便界面展示重试状态，而不是把服务故障伪装成本地模式。
