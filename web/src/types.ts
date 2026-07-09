export type GenMode = 't2v' | 'i2v' | 'r2v'

export interface MediaItem {
  type: 'first_frame' | 'reference_image'
  url: string
}

export interface CreateTaskParams {
  model: string
  input: {
    prompt: string
    media?: MediaItem[]
  }
  parameters?: {
    resolution?: '720P' | '1080P'
    ratio?: string
    duration?: number
    watermark?: boolean
    seed?: number
  }
}

export type TaskStatus =
  | 'PENDING'
  | 'RUNNING'
  | 'SUCCEEDED'
  | 'FAILED'
  | 'CANCELED'
  | 'UNKNOWN'

export interface TaskOutput {
  task_id: string
  task_status: TaskStatus
  submit_time?: string
  scheduled_time?: string
  end_time?: string
  video_url?: string
  orig_prompt?: string
  code?: string
  message?: string
}

export interface QueryTaskResult {
  request_id: string
  output: TaskOutput
  usage?: Record<string, unknown>
}

export interface HistoryItem {
  taskId: string
  mode: GenMode
  prompt: string
  status: TaskStatus
  videoUrl?: string
  createTime: number
}
