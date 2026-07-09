<script setup lang="ts">
import { ref, onUnmounted, onMounted, watch } from 'vue'
import { ElMessage } from 'element-plus'
import InputPanel from './components/InputPanel.vue'
import ParamPanel from './components/ParamPanel.vue'
import ResultPanel from './components/ResultPanel.vue'
import { createTask, queryTask } from './api'
import type { GenMode, QueryTaskResult, HistoryItem, CreateTaskParams, TaskStatus } from './types'

const mode = ref<GenMode>('t2v')
const prompt = ref('')
const images = ref<{ uid: number; name: string; url: string }[]>([])
const params = ref({
  resolution: '1080P' as '720P' | '1080P',
  ratio: '16:9',
  duration: 5,
  watermark: false,
  seed: undefined as number | undefined
})

const current = ref<QueryTaskResult | null>(null)
const elapsed = ref(0)
const generating = ref(false)
const history = ref<HistoryItem[]>([])

let pollTimer: ReturnType<typeof setInterval> | null = null
let elapsedTimer: ReturnType<typeof setInterval> | null = null

const modelMap: Record<GenMode, string> = {
  t2v: 'happyhorse-1.1-t2v',
  i2v: 'happyhorse-1.1-i2v',
  r2v: 'happyhorse-1.1-r2v'
}
const tabList = [
  { value: 't2v' as GenMode, label: '文生视频', hint: 'Text → Video', model: 'happyhorse-1.1-t2v' },
  { value: 'i2v' as GenMode, label: '图生视频', hint: 'Image → Video', model: 'happyhorse-1.1-i2v' },
  { value: 'r2v' as GenMode, label: '参考生视频', hint: 'Reference → Video', model: 'happyhorse-1.1-r2v' }
]

watch(mode, () => {
  images.value = []
})

const HISTORY_KEY = 'happyhorse_history'
function loadHistory() {
  try {
    const raw = localStorage.getItem(HISTORY_KEY)
    if (raw) history.value = JSON.parse(raw)
  } catch {
    /* ignore */
  }
}
function saveHistory() {
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history.value.slice(-30)))
}
loadHistory()

function resumePendingTasks() {
  const pending = history.value.filter(
    (h) => h.status === 'PENDING' || h.status === 'RUNNING'
  )
  if (pending.length === 0) return
  const last = pending[pending.length - 1]
  current.value = {
    request_id: '',
    output: { task_id: last.taskId, task_status: last.status }
  }
  startPolling(last.taskId)
}
onMounted(resumePendingTasks)

function updateHistory(taskId: string, patch: Partial<HistoryItem>) {
  const idx = history.value.findIndex((h) => h.taskId === taskId)
  if (idx >= 0) {
    history.value[idx] = { ...history.value[idx], ...patch }
    saveHistory()
  }
}

function stopPolling() {
  if (pollTimer) {
    clearInterval(pollTimer)
    pollTimer = null
  }
  if (elapsedTimer) {
    clearInterval(elapsedTimer)
    elapsedTimer = null
  }
  generating.value = false
}

function startPolling(taskId: string) {
  stopPolling()
  generating.value = true
  elapsed.value = 0
  elapsedTimer = setInterval(() => {
    elapsed.value++
  }, 1000)

  const poll = async () => {
    try {
      const res = await queryTask(taskId)
      current.value = res
      const st = res.output.task_status
      updateHistory(taskId, { status: st, videoUrl: res.output.video_url })
      if (['SUCCEEDED', 'FAILED', 'CANCELED', 'UNKNOWN'].includes(st)) {
        stopPolling()
        if (st === 'SUCCEEDED') ElMessage.success('视频生成完成！')
        else if (st === 'FAILED') ElMessage.error(res.output.message || '生成失败')
      }
    } catch (e) {
      console.error('[poll] error:', e)
    }
  }
  poll()
  pollTimer = setInterval(poll, 15000)
}

async function handleGenerate() {
  if (mode.value !== 'i2v' && !prompt.value.trim()) {
    ElMessage.warning('请输入提示词')
    return
  }
  if (mode.value !== 't2v' && images.value.length === 0) {
    ElMessage.warning('请上传图片')
    return
  }
  if (mode.value === 'i2v' && images.value.length !== 1) {
    ElMessage.warning('图生视频需上传 1 张首帧图')
    return
  }

  const input: CreateTaskParams['input'] = { prompt: prompt.value }
  if (mode.value !== 't2v') {
    input.media = images.value.map((img) => ({
      type: mode.value === 'i2v' ? 'first_frame' : 'reference_image',
      url: img.url
    }))
  }
  const parameters: CreateTaskParams['parameters'] = {
    resolution: params.value.resolution,
    duration: params.value.duration,
    watermark: params.value.watermark
  }
  if (mode.value !== 'i2v') parameters.ratio = params.value.ratio
  if (params.value.seed !== undefined && params.value.seed !== null) {
    parameters.seed = params.value.seed
  }

  try {
    const { taskId } = await createTask({
      model: modelMap[mode.value],
      input,
      parameters
    })
    current.value = {
      request_id: '',
      output: { task_id: taskId, task_status: 'PENDING' as TaskStatus }
    }
    history.value.push({
      taskId,
      mode: mode.value,
      prompt: prompt.value,
      status: 'PENDING',
      createTime: Date.now()
    })
    saveHistory()
    startPolling(taskId)
  } catch (e) {
    const msg = e instanceof Error ? e.message : '提交失败'
    ElMessage.error(msg)
  }
}

function handleResume(taskId: string) {
  const item = history.value.find((h) => h.taskId === taskId)
  if (!item) return
  if (['SUCCEEDED', 'FAILED', 'CANCELED', 'UNKNOWN'].includes(item.status)) {
    stopPolling()
    current.value = {
      request_id: '',
      output: {
        task_id: taskId,
        task_status: item.status,
        video_url: item.videoUrl,
        orig_prompt: item.prompt
      }
    }
    elapsed.value = 0
    return
  }
  current.value = {
    request_id: '',
    output: { task_id: taskId, task_status: item.status }
  }
  startPolling(taskId)
}

onUnmounted(stopPolling)
</script>

<template>
  <div class="studio">
    <!-- topbar -->
    <header class="topbar">
      <div class="brand">
        <svg class="brand-mark" width="26" height="26" viewBox="0 0 26 26" fill="none">
          <rect x="1.5" y="1.5" width="23" height="23" rx="6" stroke="currentColor" stroke-width="1.6" />
          <path d="M10.5 8.5L18 13L10.5 17.5V8.5Z" fill="currentColor" />
          <circle cx="4.5" cy="4.5" r="1" fill="currentColor" />
          <circle cx="21.5" cy="4.5" r="1" fill="currentColor" />
          <circle cx="4.5" cy="21.5" r="1" fill="currentColor" />
          <circle cx="21.5" cy="21.5" r="1" fill="currentColor" />
        </svg>
        <div class="brand-text">
          <span class="brand-name">HappyHorse</span>
          <span class="brand-sub">AI Video Studio</span>
        </div>
      </div>
      <div class="status-pill">
        <span class="status-dot"></span>
        <span class="mono">DashScope · Ready</span>
      </div>
    </header>

    <!-- desk -->
    <main class="desk">
      <!-- LEFT: control deck -->
      <section class="deck">
        <!-- mode selector -->
        <div class="block">
          <div class="kicker block-label">生成模式 / Mode</div>
          <div class="mode-switch">
            <button
              v-for="t in tabList"
              :key="t.value"
              type="button"
              class="mode-opt"
              :class="{ active: mode === t.value }"
              @click="mode = t.value"
            >
              <span class="mode-label">{{ t.label }}</span>
              <span class="mode-code mono">{{ t.model }}</span>
            </button>
          </div>
        </div>

        <!-- inputs -->
        <InputPanel v-model:prompt="prompt" v-model:images="images" :mode="mode" />

        <!-- params -->
        <ParamPanel v-model="params" :mode="mode" />

        <!-- action -->
        <div class="deck-actions">
          <button class="cta" :disabled="generating" @click="handleGenerate">
            <span v-if="!generating" class="cta-text">生成视频</span>
            <span v-else class="cta-text">生成中…</span>
          </button>
          <span v-if="generating" class="cta-note mono">POLL · 15s · 预计 1–5 min</span>
        </div>
      </section>

      <!-- RIGHT: preview bay -->
      <section class="bay">
        <ResultPanel
          :current="current"
          :history="history"
          :elapsed="elapsed"
          @resume="handleResume"
        />
      </section>
    </main>
  </div>
</template>

<style scoped>
.studio {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

/* topbar */
.topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 28px;
  border-bottom: 1px solid var(--border);
  background: rgba(21, 19, 15, 0.7);
  backdrop-filter: blur(8px);
  position: sticky;
  top: 0;
  z-index: 50;
}
.brand {
  display: flex;
  align-items: center;
  gap: 12px;
  color: var(--accent);
}
.brand-mark {
  flex-shrink: 0;
}
.brand-text {
  display: flex;
  flex-direction: column;
  line-height: 1.1;
}
.brand-name {
  font-size: 17px;
  font-weight: 700;
  color: var(--text);
  letter-spacing: -0.01em;
}
.brand-sub {
  font-family: var(--font-mono);
  font-size: 10px;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--text-faint);
}
.status-pill {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 12px;
  border: 1px solid var(--border);
  border-radius: 100px;
  background: var(--bg-surface);
  font-size: 11px;
  color: var(--text-muted);
}
.status-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--teal);
  box-shadow: 0 0 0 3px rgba(91, 168, 160, 0.18);
}

/* desk */
.desk {
  flex: 1;
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(360px, 1fr);
  gap: 22px;
  padding: 22px 28px 32px;
  max-width: 1480px;
  width: 100%;
  margin: 0 auto;
  align-items: start;
}

/* deck (left) */
.deck {
  background: var(--bg-surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 22px 24px 26px;
}
.block {
  margin-bottom: 22px;
}
.block-label {
  margin-bottom: 10px;
}

/* mode switch */
.mode-switch {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
}
.mode-opt {
  display: flex;
  flex-direction: column;
  gap: 4px;
  align-items: flex-start;
  padding: 12px 14px;
  background: var(--bg-base);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  cursor: pointer;
  transition: all 0.18s;
  text-align: left;
}
.mode-opt:hover {
  border-color: var(--border-strong);
  background: var(--bg-elevated);
}
.mode-opt.active {
  border-color: var(--accent-line);
  background: var(--accent-soft);
  box-shadow: inset 0 0 0 1px var(--accent-line);
}
.mode-label {
  font-size: 14px;
  font-weight: 600;
  color: var(--text);
}
.mode-opt.active .mode-label {
  color: var(--accent-hi);
}
.mode-code {
  font-size: 10.5px;
  color: var(--text-faint);
  letter-spacing: 0.02em;
}
.mode-opt.active .mode-code {
  color: var(--accent);
}

/* actions */
.deck-actions {
  margin-top: 8px;
  display: flex;
  align-items: center;
  gap: 16px;
}
.cta {
  position: relative;
  border: none;
  background: linear-gradient(180deg, var(--accent-hi), var(--accent));
  color: #1a1408;
  font-family: var(--font-ui);
  font-size: 15px;
  font-weight: 700;
  letter-spacing: 0.02em;
  padding: 13px 30px;
  border-radius: var(--radius-sm);
  cursor: pointer;
  box-shadow: 0 10px 28px -12px rgba(232, 165, 71, 0.6);
  transition: transform 0.12s, box-shadow 0.18s, filter 0.18s;
}
.cta:hover:not(:disabled) {
  transform: translateY(-1px);
  box-shadow: 0 14px 32px -12px rgba(232, 165, 71, 0.7);
}
.cta:active:not(:disabled) {
  transform: translateY(0);
}
.cta:disabled {
  background: var(--bg-elevated);
  color: var(--text-faint);
  box-shadow: none;
  cursor: not-allowed;
}
.cta-note {
  font-size: 11px;
  color: var(--text-faint);
  letter-spacing: 0.08em;
}

/* bay (right) */
.bay {
  position: sticky;
  top: 84px;
}

@media (max-width: 980px) {
  .desk {
    grid-template-columns: 1fr;
  }
  .bay {
    position: static;
  }
}
</style>
