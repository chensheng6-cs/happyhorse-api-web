<script setup lang="ts">
import { computed, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { UploadFilled } from '@element-plus/icons-vue'
import type { GenMode } from '../types'
import { fileToBase64 } from '../api'

interface ImgFile {
  uid: number
  name: string
  url: string
}

const props = defineProps<{ mode: GenMode }>()
const prompt = defineModel<string>('prompt', { default: '' })
const images = defineModel<ImgFile[]>('images', { default: () => [] })

const uploading = ref(false)

const isImageMode = computed(() => props.mode !== 't2v')
const maxCount = computed(() => (props.mode === 'i2v' ? 1 : 9))

async function handleRequest(option: { file: File }) {
  const file = option.file
  const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
  if (!validTypes.includes(file.type)) {
    ElMessage.error('仅支持 JPEG / JPG / PNG / WEBP 格式')
    return
  }
  if (file.size > 20 * 1024 * 1024) {
    ElMessage.error('图片大小不能超过 20MB')
    return
  }

  uploading.value = true
  try {
    const base64 = await fileToBase64(file)
    images.value.push({
      uid: Date.now() + Math.random(),
      name: file.name,
      url: base64
    })
  } catch {
    ElMessage.error('图片读取失败')
  } finally {
    uploading.value = false
  }
}

function handleRemove(file: { uid: number }) {
  images.value = images.value.filter((f) => f.uid !== file.uid)
}

function insertImageTag(n: number) {
  const tag = `[Image ${n}]`
  prompt.value = prompt.value ? `${prompt.value} ${tag}` : tag
}
</script>

<template>
  <div class="input-block">
    <!-- prompt -->
    <div class="block">
      <div class="block-head">
        <span class="kicker">提示词 / Prompt</span>
        <span class="req mono">{{ mode === 'i2v' ? 'OPTIONAL' : 'REQUIRED' }}</span>
      </div>
      <div v-if="mode === 'r2v' && images.length" class="img-tags">
        <button
          v-for="n in images.length"
          :key="n"
          type="button"
          class="img-tag mono"
          @click="insertImageTag(n)"
        >
          + Image {{ n }}
        </button>
      </div>
      <el-input
        v-model="prompt"
        type="textarea"
        :rows="6"
        :placeholder="
          mode === 'r2v'
            ? '用 [Image 1]、[Image 2] 指代参考图主体，例如：[Image 1]中身着红色旗袍的女性…'
            : '描述期望生成的视频内容…'
        "
        maxlength="2500"
        show-word-limit
        resize="none"
      />
    </div>

    <!-- images -->
    <div v-if="isImageMode" class="block">
      <div class="block-head">
        <span class="kicker">{{ mode === 'i2v' ? '首帧图片 / First Frame' : '参考图片 / Reference' }}</span>
        <span class="req mono">{{ mode === 'i2v' ? '1 IMAGE' : `1–${maxCount} IMAGES` }}</span>
      </div>
      <el-upload
        :file-list="images as any"
        :auto-upload="true"
        :http-request="handleRequest as any"
        :on-remove="handleRemove as any"
        :limit="maxCount"
        list-type="picture-card"
        accept="image/jpeg,image/png,image/webp"
        drag
        :class="{ 'single': mode === 'i2v' }"
      >
        <el-icon class="up-ic"><UploadFilled /></el-icon>
        <div class="up-txt">拖入或点击</div>
        <template #tip>
          <div class="up-tip mono">JPEG · PNG · WEBP · ≤20MB · 短边≥400px</div>
        </template>
      </el-upload>
    </div>
  </div>
</template>

<style scoped>
.input-block {
  display: flex;
  flex-direction: column;
  gap: 20px;
  margin-bottom: 4px;
}
.block-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin-bottom: 9px;
}
.req {
  font-size: 10px;
  color: var(--text-faint);
  letter-spacing: 0.12em;
}
.img-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 9px;
}
.img-tag {
  border: 1px solid var(--border);
  background: var(--bg-base);
  color: var(--accent);
  font-size: 11px;
  padding: 3px 9px;
  border-radius: 100px;
  cursor: pointer;
  transition: all 0.15s;
}
.img-tag:hover {
  border-color: var(--accent-line);
  background: var(--accent-soft);
}
.up-ic {
  font-size: 22px;
  color: var(--text-faint);
}
.up-txt {
  font-size: 11px;
  color: var(--text-faint);
  margin-top: 4px;
}
.up-tip {
  font-size: 10px;
  letter-spacing: 0.04em;
  color: var(--text-faint);
  margin-top: 6px;
}
.single :deep(.el-upload--picture-card) {
  width: 132px;
  height: 132px;
}
.single :deep(.el-upload-list--picture-card .el-upload-list__item) {
  width: 132px;
  height: 132px;
}
:deep(.el-upload-list--picture-card .el-upload-list__item),
:deep(.el-upload--picture-card) {
  width: 132px;
  height: 132px;
}
</style>
