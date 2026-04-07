<template>
  <div class="mt-4 bg-white rounded-2xl p-4 shadow-sm">
    <h3 class="font-semibold text-sm text-text-light mb-3">🌸 花期状态</h3>
    <div class="space-y-3">
      <div class="flex justify-between text-sm">
        <span class="text-text-light">花期</span>
        <span class="font-medium">{{ spot?.period }}</span>
      </div>
      <div class="flex justify-between text-sm">
        <span class="text-text-light">最佳观赏</span>
        <span class="font-medium text-primary">{{ spot?.peak }}</span>
      </div>
      <div class="mt-3">
        <div class="flex justify-between text-xs mb-1">
          <span>当前进度</span>
          <span class="text-primary font-medium">{{ spot?.statusText }}</span>
        </div>
        <div class="h-2 bg-gray-100 rounded-full overflow-hidden">
          <div class="h-full progress-peak rounded-full transition-all duration-500" :style="{ width: `${spot?.progress || 0}%` }"></div>
        </div>
      </div>
      <p class="text-xs text-text-light mt-2">🕐 已更新：1小时前</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { Spot } from '@/types'

defineProps<{
  spot?: Spot
}>()
</script>
