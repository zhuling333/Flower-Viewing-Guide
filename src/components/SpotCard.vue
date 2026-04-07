<template>
  <div class="bg-white rounded-2xl p-4 shadow-sm card-hover cursor-pointer" @click="$emit('click')">
    <div class="flex gap-4">
      <div :class="['w-20 h-20 rounded-xl bg-gradient-to-br flex items-center justify-center text-3xl flex-shrink-0', spot.bgColor]">
        {{ spot.icon }}
      </div>
      <div class="flex-1 min-w-0">
        <div class="flex items-center gap-2">
          <h3 class="font-semibold text-base truncate">{{ spot.name }}</h3>
          <span class="px-2 py-0.5 bg-peak/20 text-primary-dark text-xs rounded-full">{{ spot.statusText }}</span>
        </div>
        <p class="text-text-light text-sm mt-1">{{ spot.flowerName }} · {{ spot.district }}</p>
        <div class="flex items-center gap-3 mt-2 text-xs text-text-light">
          <span class="flex items-center gap-1">
            <svg class="w-3 h-3" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z"/>
            </svg>
            距您{{ spot.distance }}
          </span>
          <span>⭐ {{ spot.rating }}</span>
        </div>
      </div>
    </div>
    <div class="mt-3 flex gap-2">
      <button
        @click.stop="$emit('navigate', spot.id)"
        class="flex-1 py-2 bg-primary text-white rounded-xl text-sm font-medium btn-press"
      >
        去导航
      </button>
      <button
        @click.stop="$emit('checkin', spot.id)"
        class="flex-1 py-2 bg-white border-2 border-primary text-primary rounded-xl text-sm font-medium btn-press"
      >
        去打卡
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { Spot } from '@/types'

defineProps<{
  spot: Spot
}>()

defineEmits<{
  (e: 'click'): void
  (e: 'navigate', id: string): void
  (e: 'checkin', id: string): void
}>()
</script>

<style scoped>
.btn-press { transition: transform 0.1s ease; }
.btn-press:active { transform: scale(0.95); }
.card-hover { transition: all 0.2s ease-out; }
.card-hover:hover { transform: translateY(-2px); box-shadow: 0 8px 24px rgba(0,0,0,0.12); }
</style>
