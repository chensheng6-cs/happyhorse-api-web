<script setup lang="ts">
import { computed } from 'vue'
import { Download } from '@element-plus/icons-vue'
import type { QueryTaskResult, HistoryItem, TaskStatus } from '../types'

const props = defineProps<{
  current: QueryTaskResult | null
  history: HistoryItem[]
  elapsed: number
}>()
const emit = defineEmits<{ resume: [taskId: string] }>()

const statusLabel: Record<TaskStatus, string> = {
  PENDING: '排队中',
  RUNNING: '生成中',
  SUCCEEDED: '已完成',
  FAILED: '失败',
  CANCELED: '已取消',
  UNKNOWN: '未知'
}

const isRunning = computed(
  () =>
    props.current?.output.task_status === 'PENDING' ||
    props.current?.output.task_status === 'RUNNING'
)

const modeText: Record<string, string> = {
  t2v: 'T2V',
  i2v: 'I2V',
  r2v: 'R2V'
}

function formatTime(ts: number) {
  const d = new Date(ts)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}
</script>

<template>
  <div class="result">
    <!-- ===== Preview Monitor (the hero) ===== -->
    <div class="monitor-wrap">
      <div class="monitor-head">
        <span class="kicker">输出监视器 / Output</span>
        <span v-if="current" class="mono state-tag" :class="('s-' + current.output.task_status).toLowerCase()">
          {{ statusLabel[current.output.task_status] }}
        </span>
      </div>

      <div class="monitor vf" :class="{ rendering: isRunning }">
        <span class="corner tl" /><span class="corner tr" />
        <span class="corner bl" /><span class="corner br" />

        <!-- empty -->
        <div v-if="!current" class="screen empty">
          <svg width="46" height="46" viewBox="0 0 46 46" fill="none">
            <rect x="3" y="9" width="40" height="28" rx="4" stroke="currentColor" stroke-width="1.5" opacity="0.5" />
            <path d="M18 18L30 23L18 28V18Z" fill="currentColor" opacity="0.5" />
          </svg>
          <p class="empty-title">等待生成</p>
          <p class="empty-sub mono">SUBMIT A TASK TO BEGIN</p>
        </div>

        <!-- rendering -->
        <div v-else-if="isRunning" class="screen rendering-screen">
          <div class="scan" />
          <div class="render-meta">
            <div class="render-status mono">{{ current.output.task_status }}</div>
            <div class="render-elapsed mono">{{ elapsed }}<span>s</span></div>
            <div class="render-hint">视频渲染中，请稍候</div>
          </div>
        </div>

        <!-- done -->
        <div v-else-if="current.output.video_url" class="screen done">
          <video :src="current.output.video_url" controls playsinline class="player" />
        </div>

        <!-- failed / other -->
        <div v-else class="screen failed">
          <div class="fail-code mono">{{ current.output.code || current.output.task_status }}</div>
          <p class="fail-msg">{{ current.output.message || statusLabel[current.output.task_status] }}</p>
        </div>
      </div>

      <!-- monitor readout strip -->
      <div v-if="current" class="readout mono">
        <span><i>TASK</i> {{ current.output.task_id?.slice(0, 8) }}…</span>
        <span v-if="isRunning"><i>ELAPSED</i> {{ elapsed }}s</span>
        <span v-if="current.output.video_url">
          <a class="dl" :href="current.output.video_url" target="_blank">
            <el-icon><Download /></el-icon> 下载 MP4
          </a>
        </span>
      </div>
    </div>

    <!-- ===== History ===== -->
    <div class="history">
      <div class="history-head">
        <span class="kicker">历史记录 / History</span>
        <span class="mono count">{{ history.length }}</span>
      </div>
      <div v-if="!history.length" class="history-empty">暂无记录</div>
      <div v-else class="history-list">
        <button
          v-for="item in [...history].reverse()"
          :key="item.taskId"
          class="h-item"
          :class="{ active: current?.output.task_id === item.taskId }"
          @click="emit('resume', item.taskId)"
        >
          <span class="h-dot" :class="('s-' + item.status).toLowerCase()" />
          <span class="h-main">
            <span class="h-top">
              <span class="mono h-mode">{{ modeText[item.mode] }}</span>
              <span class="mono h-status" :class="('s-' + item.status).toLowerCase()">{{ statusLabel[item.status] }}</span>
              <span class="mono h-time">{{ formatTime(item.createTime) }}</span>
            </span>
            <span class="h-prompt">{{ item.prompt || '(无提示词)' }}</span>
          </span>
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.result {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

/* ---------- monitor ---------- */
.monitor-wrap {
  background: var(--bg-surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 16px;
}
.monitor-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}
.state-tag {
  font-size: 11px;
  padding: 3px 9px;
  border-radius: 100px;
  border: 1px solid var(--border);
  background: var(--bg-base);
  color: var(--text-muted);
}
.state-tag.s-succeeded {
  color: var(--success);
  border-color: rgba(124, 192, 127, 0.4);
  background: rgba(124, 192, 127, 0.1);
}
.state-tag.s-running {
  color: var(--teal);
  border-color: rgba(91, 168, 160, 0.4);
  background: rgba(91, 168, 160, 0.1);
}
.state-tag.s-failed {
  color: var(--danger);
  border-color: rgba(224, 116, 107, 0.4);
  background: rgba(224, 116, 107, 0.1);
}

.monitor {
  position: relative;
  background: #0d0c0a;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  aspect-ratio: 16 / 9;
  overflow: hidden;
}
.monitor.rendering {
  box-shadow: inset 0 0 60px rgba(232, 165, 71, 0.08);
}
.monitor .corner {
  z-index: 3;
}

.screen {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
}

/* empty */
.empty {
  flex-direction: column;
  gap: 10px;
  color: var(--text-faint);
}
.empty-title {
  margin: 4px 0 0;
  font-size: 14px;
  font-weight: 500;
  color: var(--text-muted);
}
.empty-sub {
  font-size: 10px;
  letter-spacing: 0.18em;
  color: var(--text-faint);
}

/* rendering */
.rendering-screen {
  background:
    radial-gradient(circle at 50% 50%, rgba(232, 165, 71, 0.08), transparent 70%),
    #0d0c0a;
}
.scan {
  position: absolute;
  left: 0;
  right: 0;
  height: 2px;
  background: linear-gradient(90deg, transparent, var(--accent), transparent);
  opacity: 0.7;
  animation: vf-scan 2.4s ease-in-out infinite;
  box-shadow: 0 0 16px 2px rgba(232, 165, 71, 0.4);
}
@keyframes vf-scan {
  0% {
    top: 8%;
  }
  50% {
    top: 88%;
  }
  100% {
    top: 8%;
  }
}
.render-meta {
  text-align: center;
}
.render-status {
  font-size: 11px;
  letter-spacing: 0.22em;
  color: var(--accent);
}
.render-elapsed {
  font-size: 40px;
  font-weight: 600;
  color: var(--text);
  line-height: 1;
  margin: 8px 0 6px;
}
.render-elapsed span {
  font-size: 16px;
  color: var(--text-faint);
  margin-left: 2px;
}
.render-hint {
  font-size: 12px;
  color: var(--text-muted);
}

/* done */
.done {
  background: #000;
}
.player {
  width: 100%;
  height: 100%;
  object-fit: contain;
  display: block;
}

/* failed */
.failed {
  flex-direction: column;
  gap: 8px;
  text-align: center;
  padding: 20px;
}
.fail-code {
  font-size: 12px;
  letter-spacing: 0.1em;
  color: var(--danger);
}
.fail-msg {
  font-size: 13px;
  color: var(--text-muted);
  max-width: 80%;
}

/* readout strip */
.readout {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  margin-top: 12px;
  padding: 10px 12px;
  background: var(--bg-base);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  font-size: 11px;
  color: var(--text-muted);
}
.readout i {
  font-style: normal;
  color: var(--text-faint);
  margin-right: 5px;
  letter-spacing: 0.1em;
}
.readout .dl {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: var(--accent);
  text-decoration: none;
}
.readout .dl:hover {
  color: var(--accent-hi);
}

/* ---------- history ---------- */
.history {
  background: var(--bg-surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 16px;
}
.history-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}
.count {
  font-size: 11px;
  color: var(--text-faint);
}
.history-empty {
  text-align: center;
  color: var(--text-faint);
  font-size: 13px;
  padding: 22px 0;
}
.history-list {
  display: flex;
  flex-direction: column;
  gap: 7px;
  max-height: 340px;
  overflow-y: auto;
  padding-right: 4px;
}
.h-item {
  display: flex;
  gap: 10px;
  width: 100%;
  text-align: left;
  padding: 10px 12px;
  background: var(--bg-base);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  cursor: pointer;
  transition: border-color 0.16s, background 0.16s;
}
.h-item:hover {
  border-color: var(--border-strong);
  background: var(--bg-elevated);
}
.h-item.active {
  border-color: var(--accent-line);
  background: var(--accent-soft);
}
.h-dot {
  flex-shrink: 0;
  width: 8px;
  height: 8px;
  margin-top: 5px;
  border-radius: 50%;
  background: var(--text-faint);
}
.h-dot.s-running {
  background: var(--teal);
  box-shadow: 0 0 0 3px rgba(91, 168, 160, 0.16);
}
.h-dot.s-succeeded {
  background: var(--success);
}
.h-dot.s-failed {
  background: var(--danger);
}
.h-dot.s-pending {
  background: var(--accent);
}
.h-main {
  flex: 1;
  min-width: 0;
}
.h-top {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 3px;
}
.h-mode {
  font-size: 10px;
  color: var(--text-muted);
  padding: 1px 5px;
  border: 1px solid var(--border);
  border-radius: 4px;
}
.h-status {
  font-size: 10px;
  color: var(--text-faint);
}
.h-status.s-succeeded {
  color: var(--success);
}
.h-status.s-failed {
  color: var(--danger);
}
.h-status.s-running {
  color: var(--teal);
}
.h-time {
  font-size: 10px;
  color: var(--text-faint);
  margin-left: auto;
}
.h-prompt {
  display: block;
  font-size: 12.5px;
  color: var(--text-muted);
  line-height: 1.45;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  word-break: break-all;
}
</style>
