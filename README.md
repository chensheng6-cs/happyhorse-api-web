# HappyHorse 视频生成

基于阿里云百炼 HappyHorse 模型的网页版 AI 视频生成工具，支持**文生视频**、**图生视频（首帧）**、**参考生视频（多图）**三种模式。前后端合一，单端口运行，便于本地使用和换环境部署。

## 目录结构

```
happyHorse/
├── server/              # 后端 Express 代理（持有 API Key）
│   ├── index.js         # 服务入口（API 代理 + 静态托管）
│   ├── .env             # API Key 与 Endpoint 配置（需自行填写）
│   ├── .env.example     # 配置模板
│   ├── public/          # 前端构建产物（npm run build:web 生成）
│   └── package.json
└── web/                 # 前端 Vue3 + Vite + Element Plus
    ├── src/
    └── package.json
```

## 环境要求

- **Node.js 18+**（推荐 20+，已验证 v24 可用）
- 网络可访问阿里云 DashScope（`*.aliyuncs.com`）
- 已开通阿里云百炼服务，并获得 HappyHorse 模型的 API Key

## 配置 API Key

编辑 `server/.env`（若无则复制 `.env.example`）：

```ini
# 阿里云百炼 DashScope API Key（必填）
DASHSCOPE_API_KEY=sk-xxxxxxxxxxxxxxxx

# DashScope Endpoint（只填域名，不要带路径！）
# 华北2(北京)默认：https://dashscope.aliyuncs.com
# 业务空间专属域名示例：https://{WorkspaceId}.cn-beijing.maas.aliyuncs.com
DASHSCOPE_BASE_URL=https://dashscope.aliyuncs.com

# 后端服务端口
PORT=3001
```

> **重要**：`DASHSCOPE_BASE_URL` 只填到域名，**不要**包含 `/api/v1/...` 路径，否则 URL 会重复拼接导致 `AccessDenied` 报错。

---

## 两种运行模式

本工程支持两种运行模式，可按需选择。

### 模式一：本地开发模式（前后端分离，支持热更新）

适合开发调试，修改代码即时生效。

```powershell
# 终端 1：启动后端（文件变动自动重启）
cd server
npm install
npm run dev

# 终端 2：启动前端（Vite HMR 热更新）
cd web
npm install
npm run dev
```

- 前端访问：`http://localhost:5173`
- 后端 API：`http://localhost:3001`
- 前端通过 Vite 代理自动把 `/api` 转发到后端 3001 端口

### 模式二：合一部署模式（单端口，换环境/分发用）

前端构建为静态文件，由后端 Express 托管，单端口运行。

```powershell
cd server
npm install
npm run build:web     # 构建前端到 server/public
npm start             # 启动服务（前端 + API 同端口）
```

- 访问：`http://localhost:3001`（页面和 API 同一个端口）

| 对比项 | 本地开发模式 | 合一部署模式 |
|--------|-------------|-------------|
| 访问地址 | `localhost:5173` | `localhost:3001` |
| 端口数量 | 2 个（5173 + 3001） | 1 个（3001） |
| 热更新 | 支持（改代码即时生效） | 不支持（需重新 build） |
| 适用场景 | 日常开发调试 | 换环境运行 / 给他人使用 |
| 启动命令 | `npm run dev`（各端） | `build:web` + `npm start` |

---

## 换环境运行步骤

将整个 `happyHorse` 目录拷贝到新环境（需已安装 Node.js 18+），然后：

```powershell
# 1. 安装后端依赖
cd server
npm install

# 2. 构建前端到 server/public（首次必须执行）
npm run build:web

# 3. 配置 API Key
#    编辑 server/.env，填入 DASHSCOPE_API_KEY 和 DASHSCOPE_BASE_URL

# 4. 启动服务
npm start

# 5. 浏览器访问
#    http://localhost:3001
```

> 如果 `server/public` 已存在（之前构建过），可跳过第 2 步。
> 换环境必须拷贝**整个工程**（含 `web/` 源码），因为 `build:web` 需要前端源码来构建。

---

## 启动确认：测试接口

后端启动后，访问以下接口可确认服务状态与配置是否正常：

```
http://localhost:3001/api/health
```

返回字段说明：

| 字段 | 含义 |
|------|------|
| `ok` | `true` 表示后端已成功启动 |
| `status` | 服务状态，固定为 `running` |
| `uptimeSeconds` | 服务已运行时长（秒） |
| `port` | 监听端口 |
| `dashscopeBaseUrl` | 当前配置的 DashScope Endpoint |
| `apiKeyConfigured` | `true` 表示已配置 API Key |
| `apiKeyPreview` | API Key 脱敏预览（如 `sk-637...8923`） |
| `webBuilt` | `true` 表示前端已构建（合一模式访问页面的前提） |
| `serverTime` | 服务器当前时间 |

**排查指引**：

- `ok: true` → 后端正常启动。
- `apiKeyConfigured: false` → `.env` 未配置 `DASHSCOPE_API_KEY`。
- `webBuilt: false` → 前端未构建，合一模式下访问页面会提示构建，请运行 `npm run build:web`。

返回示例：

```json
{
  "ok": true,
  "status": "running",
  "uptimeSeconds": 12,
  "port": "3001",
  "dashscopeBaseUrl": "https://dashscope.aliyuncs.com",
  "apiKeyConfigured": true,
  "apiKeyPreview": "sk-637...8923",
  "webBuilt": true,
  "serverTime": "2026/7/9 19:17:56"
}
```

---

## 常见问题

### 启动报 `Error: listen EADDRINUSE`（端口被占用）

3001 端口被旧进程占用，清理后重启：

```powershell
# 查找并结束占用 3001 的进程
Get-NetTCPConnection -LocalPort 3001 -State Listen |
  Select-Object -ExpandProperty OwningProcess -Unique |
  ForEach-Object { Stop-Process -Id $_ -Force }
```

### 生成视频报 `AccessDenied: does not support asynchronous calls`

通常是 `DASHSCOPE_BASE_URL` 配置错误（填了完整路径）。请确保只填域名，例如：
- 正确：`https://dashscope.aliyuncs.com`
- 错误：`https://dashscope.aliyuncs.com/api/v1/services/...`

### 访问页面提示"前端尚未构建"

合一模式下未构建前端，运行：

```powershell
cd server
npm run build:web
```

### 生成的视频链接失效

DashScope 返回的 `video_url` 有效期 **24 小时**，请及时下载保存。
