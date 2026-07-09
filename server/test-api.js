import dotenv from 'dotenv'
dotenv.config()

const API_KEY = process.env.DASHSCOPE_API_KEY
const BASE_URL = process.env.DASHSCOPE_BASE_URL || 'https://dashscope.aliyuncs.com'

console.log('=== HappyHorse API 诊断 ===')
console.log('API Key:', API_KEY ? `${API_KEY.slice(0, 6)}...${API_KEY.slice(-4)}` : '(未配置!)')
console.log('Endpoint:', BASE_URL)
console.log('')

async function testCreateTask() {
  const url = `${BASE_URL}/api/v1/services/aigc/video-generation/video-synthesis`
  const body = {
    model: 'happyhorse-1.0-t2v',
    input: { prompt: '一座由硬纸板搭建的微型城市，夜晚焕发生机' },
    parameters: { resolution: '720P', ratio: '16:9', duration: 5 }
  }

  console.log('[1] 测试创建任务（带 X-DashScope-Async: enable）')
  console.log('    URL:', url)

  const resp = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${API_KEY}`,
      'X-DashScope-Async': 'enable'
    },
    body: JSON.stringify(body)
  })

  console.log('    HTTP 状态码:', resp.status)
  const data = await resp.json()
  console.log('    响应:', JSON.stringify(data, null, 2))

  if (data.code === 'AccessDenied') {
    console.log('')
    console.log('!!! 诊断结果: AccessDenied !!!')
    console.log('请按以下步骤排查:')
    console.log('  1. 登录百炼控制台 https://bailian.console.aliyun.com')
    console.log('  2. 进入「模型广场」，搜索 HappyHorse，确认模型已开通/已授权')
    console.log('  3. 确认 API Key 所在业务空间有 HappyHorse 的调用权限')
    console.log('     (子业务空间的 Key 需主账号管理员单独授权)')
    console.log('  4. 确认 API Key 地域为华北2(北京)，与 endpoint 一致')
    console.log('  5. 确认账户已开通百炼服务(模型广场首次需免费开通)')
  } else if (data.output && data.output.task_id) {
    console.log('')
    console.log('>>> 创建成功! task_id:', data.output.task_id)
    console.log('    说明 API Key 和模型授权均正常，问题出在前端/后端代码')

    console.log('')
    console.log('[2] 测试查询任务结果')
    const qResp = await fetch(`${BASE_URL}/api/v1/tasks/${data.output.task_id}`, {
      headers: { Authorization: `Bearer ${API_KEY}` }
    })
    const qData = await qResp.json()
    console.log('    响应:', JSON.stringify(qData, null, 2))
  }
}

testCreateTask().catch((err) => {
  console.error('诊断脚本出错:', err)
})
