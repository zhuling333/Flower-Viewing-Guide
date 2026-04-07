<template>
  <div class="min-h-screen bg-bg flex flex-col items-center justify-center p-6">
    <div class="bg-white rounded-3xl p-6 shadow-xl max-w-sm w-full">
      <div class="text-center mb-4">
        <span class="text-lg">🌸 赏花成就 🌸</span>
      </div>
      <div :class="['aspect-square bg-gradient-to-br rounded-2xl flex items-center justify-center text-6xl mb-4', checkIn?.bgColor || 'from-pink-100 to-pink-200']">
        {{ checkIn?.icon || '🌸' }}
      </div>
      <div class="border-t border-dashed pt-4 space-y-2 text-center">
        <p class="font-semibold text-lg">🏞️ {{ checkIn?.spotName || '景点名称' }}</p>
        <p class="text-sm text-text-light">{{ checkIn?.icon }} {{ checkIn?.flower }} · {{ getBloomingText(checkIn?.blooming) }}</p>
        <p class="text-xs text-text-light">📅 {{ checkIn?.date || today }}</p>
        <p class="text-xs text-text-light">📍 上海市</p>
      </div>
      <div class="border-t border-dashed mt-4 pt-4 text-center">
        <p class="text-sm text-primary">🌸 已打卡 {{ checkInsStore.checkInCount }} 个赏花地 🌸</p>
      </div>
    </div>
    <div class="flex gap-3 mt-6 max-w-sm w-full">
      <button @click="shareToWechat" class="flex-1 py-3 bg-green-500 text-white rounded-xl text-sm font-medium btn-press flex items-center justify-center gap-2">
        <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M8.691 2.188C3.891 2.188 0 5.476 0 9.53c0 2.212 1.17 4.203 3.002 5.55a.59.59 0 01.213.665l-.39 1.48c-.019.07-.048.141-.048.213 0 .163.13.295.29.295a.326.326 0 00.167-.054l1.903-1.114a.864.864 0 01.717-.098 10.16 10.16 0 002.837.403c.276 0 .543-.027.811-.05-.857-2.578.157-4.972 1.932-6.446 1.703-1.415 3.882-1.98 5.853-1.838-.576-3.583-4.196-6.348-8.596-6.348z"/></svg>
        分享微信
      </button>
      <button @click="saveImage" class="flex-1 py-3 bg-white border-2 border-primary text-primary rounded-xl text-sm font-medium btn-press flex items-center justify-center gap-2">
        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>
        保存图片
      </button>
    </div>
    <button @click="checkInAnother" class="mt-4 text-primary text-sm font-medium btn-press">
      再打卡一个
    </button>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useCheckInsStore } from '@/stores'

const router = useRouter()
const checkInsStore = useCheckInsStore()

const checkIn = computed(() => {
  const checkIns = checkInsStore.checkIns
  return checkIns.length > 0 ? checkIns[checkIns.length - 1] : null
})

const today = new Date().toLocaleDateString('zh-CN')

function getBloomingText(status?: string) {
  const map: Record<string, string> = {
    budding: '含苞待放',
    early: '初开',
    peak: '盛放中',
    fading: '凋谢'
  }
  return map[status || ''] || '盛放中'
}

function shareToWechat() {
  alert('请在微信中打开，点击分享按钮')
}

function saveImage() {
  alert('图片已保存到相册')
}

function checkInAnother() {
  router.push('/')
}
</script>

<style scoped>
.btn-press { transition: transform 0.1s ease; }
.btn-press:active { transform: scale(0.95); }
</style>
