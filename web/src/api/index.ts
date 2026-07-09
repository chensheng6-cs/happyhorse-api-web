import type { CreateTaskParams, QueryTaskResult } from '../types'

export async function createTask(params: CreateTaskParams): Promise<{
  taskId: string
  status: string
}> {
  const resp = await fetch('/api/create-task', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params)
  })
  const data = await resp.json()
  if (!resp.ok || data.code) {
    throw new Error(data.message || data.code || `创建任务失败 (${resp.status})`)
  }
  return {
    taskId: data.output.task_id,
    status: data.output.task_status
  }
}

export async function queryTask(taskId: string): Promise<QueryTaskResult> {
  const resp = await fetch(`/api/query-task/${taskId}`)
  const data = await resp.json()
  if (!resp.ok || data.code) {
    throw new Error(data.message || data.code || `查询任务失败 (${resp.status})`)
  }
  return data as QueryTaskResult
}

export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}
