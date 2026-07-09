<script setup lang="ts">
import type { GenMode } from '../types'

interface ParamData {
  resolution: '720P' | '1080P'
  ratio: string
  duration: number
  watermark: boolean
  seed: number | undefined
}

const props = defineProps<{
  modelValue: ParamData
  mode: GenMode
}>()
const emit = defineEmits<{ 'update:modelValue': [ParamData] }>()

const ratios = ['16:9', '9:16', '1:1', '4:3', '3:4', '4:5', '5:4', '9:21', '21:9']

function update(patch: Partial<ParamData>) {
  emit('update:modelValue', { ...props.modelValue, ...patch })
}
</script>

<template>
  <div class="params">
    <div class="p-head">
      <span class="kicker">生成参数 / Parameters</span>
    </div>

    <div class="p-grid">
      <!-- resolution -->
      <div class="p-cell">
        <label class="p-label mono">RESOLUTION</label>
        <el-radio-group
          :model-value="modelValue.resolution"
          @update:model-value="(v: string) => update({ resolution: v as '720P' | '1080P' })"
        >
          <el-radio-button value="720P">720P</el-radio-button>
          <el-radio-button value="1080P">1080P</el-radio-button>
        </el-radio-group>
      </div>

      <!-- ratio -->
      <div class="p-cell">
        <label class="p-label mono">RATIO</label>
        <el-select
          :model-value="modelValue.ratio"
          :disabled="mode === 'i2v'"
          placeholder="跟随首帧"
          @update:model-value="(v: string) => update({ ratio: v })"
        >
          <el-option v-for="r in ratios" :key="r" :label="r" :value="r" />
        </el-select>
        <span v-if="mode === 'i2v'" class="p-hint mono">跟随首帧</span>
      </div>

      <!-- duration -->
      <div class="p-cell span-2">
        <label class="p-label mono">
          DURATION
          <span class="p-val">{{ modelValue.duration }}s</span>
        </label>
        <el-slider
          :model-value="modelValue.duration"
          :min="3"
          :max="15"
          :step="1"
          show-stops
          @update:model-value="(v: number) => update({ duration: v })"
        />
      </div>

      <!-- watermark -->
      <div class="p-cell">
        <label class="p-label mono">WATERMARK</label>
        <el-switch
          :model-value="modelValue.watermark"
          @update:model-value="(v: boolean) => update({ watermark: v })"
        />
      </div>

      <!-- seed -->
      <div class="p-cell">
        <label class="p-label mono">SEED</label>
        <el-input-number
          :model-value="modelValue.seed"
          :min="0"
          :max="2147483647"
          placeholder="random"
          controls-position="right"
          @update:model-value="(v: number | undefined) => update({ seed: v })"
        />
      </div>
    </div>
  </div>
</template>

<style scoped>
.params {
  margin-bottom: 20px;
}
.p-head {
  margin-bottom: 12px;
}
.p-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px 20px;
}
.p-cell {
  display: flex;
  flex-direction: column;
  gap: 7px;
}
.p-cell.span-2 {
  grid-column: 1 / -1;
}
.p-label {
  font-size: 10px;
  letter-spacing: 0.14em;
  color: var(--text-faint);
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.p-val {
  color: var(--accent);
  font-weight: 600;
  letter-spacing: 0.02em;
}
.p-hint {
  font-size: 10px;
  color: var(--text-faint);
  margin-top: -2px;
}
:deep(.el-select) {
  width: 100%;
}
:deep(.el-input-number) {
  width: 100%;
}
:deep(.el-radio-group) {
  display: flex;
}
:deep(.el-radio-button) {
  flex: 1;
}
:deep(.el-radio-button__inner) {
  width: 100%;
  text-align: center;
}
</style>
