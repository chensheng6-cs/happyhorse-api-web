import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import path from 'path'
import fs from 'fs'
import { fileURLToPath } from 'url'

dotenv.config()

const app = express()

const API_KEY = process.env.DASHSCOPE_API_KEY
const BASE_URL = process.env.DASHSCOPE_BASE_URL || 'https://dashscope.aliyuncs.com'
const PORT = process.env.PORT || 3001

if (!API_KEY) {
  console.error('[启动失败] 请在 server/.env 中配置 DASHSCOPE_API_KEY')
  process.exit(1)
}

// base64 图片体积较大，放宽 body 限制
app.use(cors())
app.use(express.json({ limit: '60mb' }))

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const indexFile = path.join(__dirname, 'public', 'index.html')
// 托管前端构建产物（前后端合一部署）
app.use(express.static(path.join(__dirname, 'public')))

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    status: 'running',
    uptimeSeconds: Math.floor(process.uptime()),
    port: PORT,
    dashscopeBaseUrl: BASE_URL,
    apiKeyConfigured: !!API_KEY,
    apiKeyPreview: API_KEY ? `${API_KEY.slice(0, 6)}...${API_KEY.slice(-4)}` : null,
    webBuilt: fs.existsSync(indexFile),
    serverTime: new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' })
  })
})

/**
 * 创建视频生成任务
 * 前端传入 { model, input, parameters }，后端透传给 DashScope
 */
app.post('/api/create-task', async (req, res) => {
  try {
    const { model, input, parameters } = req.body || {}
    if (!model || !input) {
      return res.status(400).json({ code: 'BadParam', message: '缺少 model 或 input' })
    }

    const resp = await fetch(
      `${BASE_URL}/api/v1/services/aigc/video-generation/video-synthesis`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${API_KEY}`,
          'X-DashScope-Async': 'enable'
        },
        body: JSON.stringify({ model, input, parameters })
      }
    )

    const data = await resp.json()
    if (!resp.ok) {
      return res.status(resp.status).json(data)
    }
    res.json(data)
  } catch (err) {
    console.error('[create-task] error:', err)
    res.status(500).json({ code: 'ProxyError', message: String(err) })
  }
})

/**
 * 查询任务结果
 */
app.get('/api/query-task/:taskId', async (req, res) => {
  try {
    const { taskId } = req.params
    if (!taskId) {
      return res.status(400).json({ code: 'BadParam', message: '缺少 taskId' })
    }

    const resp = await fetch(`${BASE_URL}/api/v1/tasks/${taskId}`, {
      headers: { Authorization: `Bearer ${API_KEY}` }
    })

    const data = await resp.json()
    if (!resp.ok) {
      return res.status(resp.status).json(data)
    }
    res.json(data)
  } catch (err) {
    console.error('[query-task] error:', err)
    res.status(500).json({ code: 'ProxyError', message: String(err) })
  }
})

// SPA fallback：非 /api 的 GET 请求返回前端入口
app.use((req, res, next) => {
  if (req.method === 'GET' && !req.path.startsWith('/api')) {
    if (fs.existsSync(indexFile)) {
      res.sendFile(indexFile)
    } else {
      res
        .status(200)
        .type('text/plain')
        .send('前端尚未构建，请在 server 目录运行: npm run build:web')
    }
  } else {
    next()
  }
})

app.listen(PORT, () => {
  console.log(`[HappyHorse] 已启动: http://localhost:${PORT}（前端 + API 同端口）`)
  console.log(`[DashScope] ${BASE_URL}`)
})
